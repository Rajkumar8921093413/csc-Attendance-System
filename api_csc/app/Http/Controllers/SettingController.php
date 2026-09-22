<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;

class SettingController extends Controller
{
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

        // Hostinger-friendly URL construction: accessing from public/storage
        $logoUrl = null;
        if ($setting->logo) {
            $path = public_path('storage/' . $setting->logo);
            if (File::exists($path)) {
                $logoUrl = asset('storage/' . $setting->logo);
            }
        }

        return response()->json([
            'success' => true,
            'profile' => [
                'name' => $setting->institute_name,
                'phone' => $setting->phone,
                'email' => $setting->email,
                'address' => $setting->address,
                'logoUrl' => $logoUrl,
                'gstin' => '33AAAAA0000A1Z5', // Keep static if not in DB
                'unlocked_attendance_dates' => $setting->unlocked_attendance_dates ?? [],
            ]
        ]);
    }

    public function updateProfile(Request $request)
    {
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

        // Handle File Upload specifically for Hostinger Shared Hosting
        // The user explicitly requested to store directly in public/storage
        if ($request->hasFile('logo')) {
            // Delete old logo to save space
            if ($setting->logo) {
                $oldPath = public_path('storage/' . $setting->logo);
                if (File::exists($oldPath)) {
                    File::delete($oldPath);
                }
            }

            // Save new logo directly to public/storage/logos folder
            $file = $request->file('logo');
            $path = $file->store('logos', 'public');
            $setting->logo = $path;
        }

        $setting->save();

        $logoUrl = null;
        if ($setting->logo) {
            $path = public_path('storage/' . $setting->logo);
            if (File::exists($path)) {
                $logoUrl = asset('storage/' . $setting->logo);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully',
            'profile' => [
                'name' => $setting->institute_name,
                'phone' => $setting->phone,
                'email' => $setting->email,
                'address' => $setting->address,
                'logoUrl' => $logoUrl,
                'gstin' => '33AAAAA0000A1Z5',
                'unlocked_attendance_dates' => $setting->unlocked_attendance_dates ?? [],
            ]
        ]);
    }
}
