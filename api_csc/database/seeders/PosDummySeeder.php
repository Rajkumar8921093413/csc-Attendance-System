<?php

namespace Database\Seeders;

use App\Models\Course;
use App\Models\Package;
use App\Models\PosItem;
use App\Models\PosPurchase;
use App\Models\PosPurchaseItem;
use App\Models\PosServiceLog;
use App\Models\PosServiceRecord;
use App\Models\PosStockMovement;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class PosDummySeeder extends Seeder
{
    /**
     * Standalone idempotent dummy seeder for local POS testing.
     * Intentionally NOT called in DatabaseSeeder so Hostinger production stays clean.
     */
    public function run(): void
    {
        if (!app()->environment(['local', 'testing'])) {
            $this->command?->warn('PosDummySeeder skipped: allowed only in local/testing environments.');
            return;
        }

        $userId = User::orderBy('id')->value('id');
        $packages = Package::orderBy('id')->take(3)->get();
        $courses = Course::orderBy('id')->take(3)->get();

        $pkg1 = $packages->get(0);
        $pkg2 = $packages->get(1) ?? $pkg1;
        $pkg3 = $packages->get(2) ?? $pkg1;

        $crs1 = $courses->get(0);
        $crs2 = $courses->get(1) ?? $crs1;
        $crs3 = $courses->get(2) ?? $crs1;

        $itemsSpec = [
            [
                'item_code' => 'POS-0001',
                'name' => 'DCA Complete Course Book Set',
                'category' => 'Course Book',
                'package_id' => $pkg1?->id,
                'course_id' => $crs1?->id,
                'unit' => 'set',
                'default_unit_cost' => 320.00,
                'current_stock' => 25,
                'low_stock_threshold' => 10,
                'default_supplier' => 'CSC Head Office',
                'status' => 'Active',
                'notes' => 'Includes MS Office, Windows & Internet workbook',
            ],
            [
                'item_code' => 'POS-0002',
                'name' => 'CSC Wall Calendar 2027',
                'category' => 'Calendar',
                'package_id' => null,
                'course_id' => null,
                'unit' => 'pcs',
                'default_unit_cost' => 45.00,
                'current_stock' => 40,
                'low_stock_threshold' => 10,
                'default_supplier' => 'CSC Head Office',
                'status' => 'Active',
                'notes' => 'Monthly Tamil & English institute calendar',
            ],
            [
                'item_code' => 'POS-0003',
                'name' => 'Tally Prime Practical Workbook',
                'category' => 'Course Book',
                'package_id' => $pkg2?->id,
                'course_id' => $crs2?->id,
                'unit' => 'pcs',
                'default_unit_cost' => 240.00,
                'current_stock' => 18,
                'low_stock_threshold' => 10,
                'default_supplier' => 'CSC Head Office',
                'status' => 'Active',
                'notes' => 'GST, Inventory & Payroll practical exercise book',
            ],
            [
                'item_code' => 'POS-0004',
                'name' => 'Gold Embossed Certificate Folder',
                'category' => 'Certificate Folder',
                'package_id' => null,
                'course_id' => null,
                'unit' => 'pcs',
                'default_unit_cost' => 55.00,
                'current_stock' => 30,
                'low_stock_threshold' => 10,
                'default_supplier' => 'Sri Sai Printers',
                'status' => 'Active',
                'notes' => 'Rigid royal navy folder with CSC emblem',
            ],
            [
                'item_code' => 'POS-0005',
                'name' => 'CSC Executive Diary 2027',
                'category' => 'Diary',
                'package_id' => null,
                'course_id' => null,
                'unit' => 'pcs',
                'default_unit_cost' => 140.00,
                'current_stock' => 7,
                'low_stock_threshold' => 10,
                'default_supplier' => 'CSC Head Office',
                'status' => 'Active',
                'notes' => 'Hardcover A5 planner for staff & students',
            ],
            [
                'item_code' => 'POS-0006',
                'name' => 'HDCA Programming & Tally Book Kit',
                'category' => 'Course Book',
                'package_id' => $pkg3?->id,
                'course_id' => $crs3?->id,
                'unit' => 'set',
                'default_unit_cost' => 480.00,
                'current_stock' => 4,
                'low_stock_threshold' => 10,
                'default_supplier' => 'CSC Head Office',
                'status' => 'Active',
                'notes' => 'C, C++, Python & Tally Prime combined kit',
            ],
            [
                'item_code' => 'POS-0007',
                'name' => 'A4 Lab Observation Notebook & Pen Kit',
                'category' => 'Stationery',
                'package_id' => null,
                'course_id' => null,
                'unit' => 'kit',
                'default_unit_cost' => 65.00,
                'current_stock' => 2,
                'low_stock_threshold' => 10,
                'default_supplier' => 'Metro Stationery Mart',
                'status' => 'Active',
                'notes' => 'Welcome kit notebook with branded blue pen',
            ],
            [
                'item_code' => 'POS-0008',
                'name' => 'USB Optical Mouse & Keyboard Combo',
                'category' => 'Hardware / Spare',
                'package_id' => null,
                'course_id' => null,
                'unit' => 'set',
                'default_unit_cost' => 550.00,
                'current_stock' => 0,
                'low_stock_threshold' => 10,
                'default_supplier' => 'Apex Computer Peripherals',
                'status' => 'Active',
                'notes' => 'Replacement spares for Lab 1 & Lab 2 systems',
            ],
        ];

        $seededItems = [];
        foreach ($itemsSpec as $spec) {
            $seededItems[$spec['item_code']] = PosItem::updateOrCreate(
                ['item_code' => $spec['item_code']],
                $spec
            );
        }

        // 2 Sample Purchases + Purchase Items + Stock Movements (idempotent)
        $today = Carbon::today();

        $pur1 = PosPurchase::firstOrCreate(
            ['purchase_no' => 'PUR-0001'],
            [
                'purchase_date' => $today->copy()->subDays(6)->toDateString(),
                'supplier_name' => 'CSC Head Office',
                'invoice_no' => 'HO-2026-1042',
                'payment_mode' => 'Bank Transfer',
                'payment_status' => 'Paid',
                'total_amount' => 14120.00,
                'total_quantity' => 83,
                'notes' => 'Monthly book & calendar stock consignment',
                'created_by' => $userId,
            ]
        );

        if ($pur1->wasRecentlyCreated) {
            $lines1 = [
                ['item' => $seededItems['POS-0001'], 'qty' => 25, 'cost' => 320.00],
                ['item' => $seededItems['POS-0002'], 'qty' => 40, 'cost' => 45.00],
                ['item' => $seededItems['POS-0003'], 'qty' => 18, 'cost' => 240.00],
            ];
            foreach ($lines1 as $line) {
                PosPurchaseItem::create([
                    'purchase_id' => $pur1->id,
                    'pos_item_id' => $line['item']->id,
                    'quantity' => $line['qty'],
                    'unit_cost' => $line['cost'],
                    'line_total' => round($line['qty'] * $line['cost'], 2),
                ]);
                PosStockMovement::create([
                    'pos_item_id' => $line['item']->id,
                    'movement_type' => 'PURCHASE_IN',
                    'quantity_change' => $line['qty'],
                    'stock_before' => 0,
                    'stock_after' => $line['qty'],
                    'reference_type' => 'pos_purchase',
                    'reference_id' => $pur1->id,
                    'notes' => "Purchase {$pur1->purchase_no} from {$pur1->supplier_name}",
                    'created_by' => $userId,
                ]);
            }
        }

        $pur2 = PosPurchase::firstOrCreate(
            ['purchase_no' => 'PUR-0002'],
            [
                'purchase_date' => $today->copy()->subDays(2)->toDateString(),
                'supplier_name' => 'Metro Stationery Mart',
                'invoice_no' => 'MSM-881',
                'payment_mode' => 'UPI',
                'payment_status' => 'Paid',
                'total_amount' => 2760.00,
                'total_quantity' => 39,
                'notes' => 'Certificate folders & stationery restock',
                'created_by' => $userId,
            ]
        );

        if ($pur2->wasRecentlyCreated) {
            $lines2 = [
                ['item' => $seededItems['POS-0004'], 'qty' => 30, 'cost' => 55.00],
                ['item' => $seededItems['POS-0005'], 'qty' => 7, 'cost' => 140.00],
                ['item' => $seededItems['POS-0007'], 'qty' => 2, 'cost' => 65.00],
            ];
            foreach ($lines2 as $line) {
                PosPurchaseItem::create([
                    'purchase_id' => $pur2->id,
                    'pos_item_id' => $line['item']->id,
                    'quantity' => $line['qty'],
                    'unit_cost' => $line['cost'],
                    'line_total' => round($line['qty'] * $line['cost'], 2),
                ]);
                PosStockMovement::create([
                    'pos_item_id' => $line['item']->id,
                    'movement_type' => 'PURCHASE_IN',
                    'quantity_change' => $line['qty'],
                    'stock_before' => 0,
                    'stock_after' => $line['qty'],
                    'reference_type' => 'pos_purchase',
                    'reference_id' => $pur2->id,
                    'notes' => "Purchase {$pur2->purchase_no} from {$pur2->supplier_name}",
                    'created_by' => $userId,
                ]);
            }
        }

        // 3 Sample Hardware Service Records + Timeline Logs (idempotent)
        $srv1 = PosServiceRecord::firstOrCreate(
            ['service_code' => 'SRV-0001'],
            [
                'asset_name' => 'Lab 1 Workstation CPU #04',
                'asset_category' => 'CPU',
                'asset_tag' => 'CSC-LAB1-CPU04',
                'issue_description' => 'SMPS power failure & thermal paste dried out causing sudden restarts',
                'vendor_name' => 'Sri Murugan Tech Care',
                'vendor_phone' => '9842100112',
                'sent_out_date' => $today->copy()->subDays(3)->toDateString(),
                'expected_return_date' => $today->copy()->addDays(1)->toDateString(),
                'status' => 'Sent Out',
                'service_cost' => 0.00,
                'payment_status' => 'Pending',
                'handled_by' => $userId,
            ]
        );
        if ($srv1->wasRecentlyCreated) {
            PosServiceLog::create([
                'service_record_id' => $srv1->id,
                'status' => 'Sent Out',
                'remarks' => 'Dispatched CPU tower to Sri Murugan Tech Care for SMPS inspection',
                'logged_by' => $userId,
            ]);
        }

        $srv2 = PosServiceRecord::firstOrCreate(
            ['service_code' => 'SRV-0002'],
            [
                'asset_name' => 'Reception Dell 22" LED Monitor',
                'asset_category' => 'Monitor',
                'asset_tag' => 'CSC-REC-MON01',
                'issue_description' => 'Backlight flickering on cold boot and loose HDMI port',
                'vendor_name' => 'Apex Computer Peripherals',
                'vendor_phone' => '9894511223',
                'sent_out_date' => $today->copy()->subDays(5)->toDateString(),
                'expected_return_date' => $today->toDateString(),
                'status' => 'In Progress',
                'service_cost' => 850.00,
                'payment_status' => 'Pending',
                'work_done_notes' => 'Capacitor board under replacement',
                'handled_by' => $userId,
            ]
        );
        if ($srv2->wasRecentlyCreated) {
            PosServiceLog::create([
                'service_record_id' => $srv2->id,
                'status' => 'Sent Out',
                'remarks' => 'Handed over monitor to Apex Computer Peripherals',
                'logged_by' => $userId,
            ]);
            PosServiceLog::create([
                'service_record_id' => $srv2->id,
                'status' => 'In Progress',
                'remarks' => 'Vendor confirmed power board capacitor fault; estimate Rs. 850',
                'cost_delta' => 850.00,
                'logged_by' => $userId,
            ]);
        }

        $srv3 = PosServiceRecord::firstOrCreate(
            ['service_code' => 'SRV-0003'],
            [
                'asset_name' => 'Lab 2 APC 1100VA Online UPS',
                'asset_category' => 'UPS',
                'asset_tag' => 'CSC-LAB2-UPS01',
                'issue_description' => 'Battery backup dropped under 3 minutes on load',
                'vendor_name' => 'PowerGrid Battery & UPS Solutions',
                'vendor_phone' => '9789033445',
                'sent_out_date' => $today->copy()->subDays(10)->toDateString(),
                'expected_return_date' => $today->copy()->subDays(7)->toDateString(),
                'returned_date' => $today->copy()->subDays(7)->toDateString(),
                'status' => 'Completed',
                'service_cost' => 2400.00,
                'payment_status' => 'Paid',
                'work_done_notes' => 'Replaced dual 12V 7.5Ah Exide SMF batteries and calibrated inverter relay',
                'handled_by' => $userId,
            ]
        );
        if ($srv3->wasRecentlyCreated) {
            PosServiceLog::create([
                'service_record_id' => $srv3->id,
                'status' => 'Sent Out',
                'remarks' => 'Sent Lab 2 UPS for battery load test',
                'logged_by' => $userId,
            ]);
            PosServiceLog::create([
                'service_record_id' => $srv3->id,
                'status' => 'Completed',
                'remarks' => 'Replaced dual 12V 7.5Ah batteries, tested 25 min backup, returned to Lab 2',
                'cost_delta' => 2400.00,
                'logged_by' => $userId,
            ]);
        }
    }
}
