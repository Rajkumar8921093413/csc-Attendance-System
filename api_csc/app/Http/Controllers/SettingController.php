<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;

class SettingController extends Controller
{
    private function resolveLogoUrl(?string $logo): ?string
    {
        if (!$logo) {
            return null;
        }

        $directPath = public_path($logo);
        if (File::exists($directPath)) {
            return asset($logo) . '?v=' . File::lastModified($directPath);
        }

        $legacyStoragePath = public_path('storage/' . $logo);
        if (File::exists($legacyStoragePath)) {
            return asset('storage/' . $logo) . '?v=' . File::lastModified($legacyStoragePath);
        }

        return null;
    }

    public function getProfile()
    {
        $setting = Setting::first();
        if (!$setting) {
            $setting = Setting::create([
                'institute_name' => 'Computer Software College',
                'email' => 'admin@csc-institute.com',
                'phone' => '+91 98765 43210',
                'address' => '123, Main Road, Tech Park, Chennai',
            ]);
        }

        return response()->json([
            'success' => true,
            'profile' => [
                'name' => $setting->institute_name,
                'phone' => $setting->phone,
                'email' => $setting->email,
                'address' => $setting->address,
                'logoUrl' => $this->resolveLogoUrl($setting->logo),
                'gstin' => '33AAAAA0000A1Z5',
                'unlocked_attendance_dates' => $setting->unlocked_attendance_dates ?? [],
            ]
        ]);
    }

    public function updateProfile(Request $request)
    {
        if ($request->hasFile('logo')) {
            $request->validate([
                'logo' => 'image|mimes:png,jpg,jpeg,webp,svg|max:4096',
            ]);
        }

        $setting = Setting::first();
        if (!$setting) {
            $setting = new Setting();
        }

        if ($request->has('name')) $setting->institute_name = $request->input('name');
        if ($request->has('email')) $setting->email = $request->input('email');
        if ($request->has('phone')) $setting->phone = $request->input('phone');
        if ($request->has('address')) $setting->address = $request->input('address');
        if ($request->has('unlocked_attendance_dates')) {
            $setting->unlocked_attendance_dates = is_string($request->input('unlocked_attendance_dates'))
                ? json_decode($request->input('unlocked_attendance_dates'), true)
                : $request->input('unlocked_attendance_dates');
        }

        // Direct save inside public/uploads/branding/ for shared hosting / Hostinger reliability
        if ($request->hasFile('logo')) {
            $uploadDir = public_path('uploads/branding');
            File::ensureDirectoryExists($uploadDir);

            if ($setting->logo) {
                $oldDirectPath = public_path($setting->logo);
                if (File::exists($oldDirectPath)) {
                    File::delete($oldDirectPath);
                }
                $oldLegacyPath = public_path('storage/' . $setting->logo);
                if (File::exists($oldLegacyPath)) {
                    File::delete($oldLegacyPath);
                }
            }

            $file = $request->file('logo');
            $ext = strtolower($file->getClientOriginalExtension() ?: 'png');
            $filename = 'logo_' . time() . '.' . $ext;
            $file->move($uploadDir, $filename);
            $setting->logo = 'uploads/branding/' . $filename;
        }

        $setting->save();

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully',
            'profile' => [
                'name' => $setting->institute_name,
                'phone' => $setting->phone,
                'email' => $setting->email,
                'address' => $setting->address,
                'logoUrl' => $this->resolveLogoUrl($setting->logo),
                'gstin' => '33AAAAA0000A1Z5',
                'unlocked_attendance_dates' => $setting->unlocked_attendance_dates ?? [],
            ]
        ]);
    }
}
