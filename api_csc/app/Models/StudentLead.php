<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StudentLead extends Model
{
    use HasFactory;

    protected $table = 'student_leads';

    /**
     * Canonical mapping of class prefix codes to full standard/class labels.
     */
    public const STANDARD_MAP = [
        'XE' => 'XE - 10th English',
        'XT' => 'XT - 10th Tamil',
        'MT' => 'MT - Maths CS - Tamil',
        'ME' => 'ME - Maths CS - English',
        'BT' => 'BT - Maths Bio - Tamil',
        'BE' => 'BE - Maths Bio - English',
        'PE' => 'PE - Pure Science - English',
        'PT' => 'PT - Pure Science - Tamil',
        'AT' => 'AT - Accounts - Tamil',
        'AE' => 'AE - Accounts - English',
        'HT' => 'HT - History - Tamil',
        'HE' => 'HE - History - English',
        'CE' => 'CE - Business Maths - English',
        'CT' => 'CT - Business Maths - Tamil',
        'ET' => 'ET - Geography - Tamil',
        'BC' => 'BC - Bio-CS - Tamil',
    ];

    protected $fillable = [
        'name',
        'dob',
        'gender',
        'school_name',
        'standard',
        'admit_card_number',
        'section',
        'father_guardian_name',
        'father_guardian_mobile',
        'residential_address',
        'pincode',
        'student_mobile_number',
        'instagram_id',
        'lead_status',
        'notes',
        'converted_student_id',
        'converted_at',
    ];

    protected $casts = [
        'dob' => 'date',
        'converted_at' => 'datetime',
    ];

    /**
     * Normalize a standard/class input (full label, 2-letter code, or stream label) to canonical label.
     */
    public static function normalizeStandard(?string $standard): ?string
    {
        if ($standard === null) {
            return null;
        }

        // Normalize whitespace including UTF-8 non-breaking spaces (\xC2\xA0)
        $cleaned = str_replace("\xC2\xA0", ' ', $standard);
        $trimmed = trim(preg_replace('/\s+/', ' ', $cleaned));
        if ($trimmed === '') {
            return null;
        }

        // 1. Exact or case-insensitive match against canonical labels or 2-letter codes
        foreach (self::STANDARD_MAP as $code => $label) {
            if (strcasecmp($trimmed, $label) === 0 || strcasecmp($trimmed, $code) === 0) {
                return $label;
            }
        }

        // 2. Match by leading 2-letter code followed by separator/space (e.g., "XE - 10th English", "XE 10th", "XE-10th")
        if (preg_match('/^([A-Za-z]{2})(?:\s*[-:]\s*|\s+)/i', $trimmed, $matches)) {
            $code = strtoupper($matches[1]);
            if (isset(self::STANDARD_MAP[$code])) {
                return self::STANDARD_MAP[$code];
            }
        }

        // 3. Match by stream/subject description without prefix (e.g., "10th English", "Maths CS Tamil", "Bio CS Tamil")
        $simplify = static function (string $val): string {
            return strtolower(trim(preg_replace('/\s+/', ' ', str_replace(['-', '_', '/', ':'], ' ', $val))));
        };
        $simplifiedInput = $simplify($trimmed);

        foreach (self::STANDARD_MAP as $code => $label) {
            $suffix = preg_replace('/^[A-Za-z]{2}\s*-\s*/', '', $label);
            if ($simplifiedInput === $simplify($label) || $simplifiedInput === $simplify($suffix)) {
                return $label;
            }
        }

        return $trimmed;
    }

    /**
     * Extract the 2-letter class code prefix from a standard string, or null if not mapped.
     */
    public static function extractClassPrefix(?string $standard): ?string
    {
        if ($standard === null || trim($standard) === '') {
            return null;
        }

        $normalized = self::normalizeStandard($standard);

        foreach (self::STANDARD_MAP as $code => $label) {
            if (strcasecmp((string) $normalized, $label) === 0) {
                return $code;
            }
        }

        return null;
    }

    /**
     * Generate the next unique class-wise admit card number (e.g. XE0001).
     * Must be called inside a DB transaction so lockForUpdate prevents race conditions.
     */
    public static function generateAdmitCardNumber(?string $standard): ?string
    {
        $prefix = self::extractClassPrefix($standard);
        if ($prefix === null) {
            return null;
        }

        $existingNumbers = self::where('admit_card_number', 'like', $prefix . '%')
            ->orderByRaw('LENGTH(admit_card_number) DESC')
            ->orderByDesc('admit_card_number')
            ->limit(25)
            ->lockForUpdate()
            ->pluck('admit_card_number');

        $maxSequence = 0;
        $prefixLength = strlen($prefix);

        foreach ($existingNumbers as $existing) {
            if (!is_string($existing)) {
                continue;
            }
            $suffix = substr($existing, $prefixLength);
            if ($suffix !== '' && ctype_digit($suffix)) {
                $seq = (int) $suffix;
                if ($seq > $maxSequence) {
                    $maxSequence = $seq;
                }
            }
        }

        $nextSeq = $maxSequence + 1;

        do {
            $candidate = $prefix . str_pad((string) $nextSeq, 4, '0', STR_PAD_LEFT);
            $nextSeq++;
        } while (self::where('admit_card_number', $candidate)->exists());

        return $candidate;
    }

    /**
     * Get the siblings of the student lead.
     */
    public function siblings()
    {
        return $this->hasMany(StudentLeadSibling::class, 'student_lead_id');
    }

    /**
     * Get the student record if converted to admission.
     */
    public function convertedStudent()
    {
        return $this->belongsTo(Student::class, 'converted_student_id');
    }
}
