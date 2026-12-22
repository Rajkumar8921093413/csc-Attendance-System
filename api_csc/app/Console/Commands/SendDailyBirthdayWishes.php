<?php

namespace App\Console\Commands;

use App\Http\Controllers\AnalyticsController;
use App\Services\WhatsAppService;
use Illuminate\Console\Command;

class SendDailyBirthdayWishes extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'whatsapp:send-birthdays {--force : Ignore auto toggle and send now}';

    /**
     * The console command description.
     */
    protected $description = 'Send daily automated WhatsApp birthday wishes using csc_greetings_offers template';

    /**
     * Execute the console command.
     */
    public function handle(WhatsAppService $whatsAppService, AnalyticsController $analyticsController): int
    {
        $config = $whatsAppService->getConfig();

        if (!$config['whatsapp_enabled']) {
            $this->warn('WhatsApp integration is disabled in Settings. Skipping daily birthday wishes.');
            return self::SUCCESS;
        }

        if (!$this->option('force') && empty($config['whatsapp_auto_birthday_wish'])) {
            $this->info('Auto-Send Daily Birthday Wishes toggle is disabled. Use --force to run manually.');
            return self::SUCCESS;
        }

        $birthdays = $analyticsController->getTodayBirthdaysList();
        if (empty($birthdays)) {
            $this->info('No birthdays found for today.');
            return self::SUCCESS;
        }

        $sent = 0;
        $skipped = 0;
        $alreadySent = 0;
        $failed = 0;

        foreach ($birthdays as $person) {
            $res = $whatsAppService->sendBirthdayWish(
                type: (string) $person['type'],
                id: (int) $person['id'],
                name: (string) $person['name'],
                phone: $person['phone'] ?? null,
                code: $person['code'] ?? null,
                sentBy: null,
                forceResend: false
            );

            $status = $res['status'] ?? 'failed';
            if ($status === 'sent') {
                $sent++;
            } elseif ($status === 'already_sent') {
                $alreadySent++;
            } elseif ($status === 'skipped') {
                $skipped++;
            } else {
                $failed++;
            }
        }

        $this->info("Daily birthday wishes finished: sent={$sent}, already_sent={$alreadySent}, skipped={$skipped}, failed={$failed}");
        return self::SUCCESS;
    }
}
