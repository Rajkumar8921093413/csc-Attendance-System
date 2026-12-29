<?php

namespace App\Http\Controllers;

use App\Models\Offer;
use Illuminate\Http\Request;

class OfferController extends Controller
{
    public function index(Request $request)
    {
        $query = Offer::orderBy('id', 'desc');
        if ($request->has('search')) {
            $search = $request->input('search');
            $query->where('offer_name', 'like', "%{$search}%");
        }
        $offers = $query->paginate(15);
        return response()->json($offers);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'offer_name' => 'required|string|max:255',
            'from_date' => 'required|date',
            'to_date' => 'required|date|after_or_equal:from_date',
            'is_merit_based' => 'required|boolean',
            'discount_percentage' => 'required_if:is_merit_based,false|nullable|numeric|min:0|max:100',
            'merit_brackets' => 'required_if:is_merit_based,true|nullable|array',
            'merit_brackets.*.from_mark' => 'required_with:merit_brackets|numeric',
            'merit_brackets.*.to_mark' => 'required_with:merit_brackets|numeric',
            'merit_brackets.*.percentage' => 'required_with:merit_brackets|numeric|min:0|max:100',
            'status' => 'required|in:Active,Inactive',
        ]);

        $offer = Offer::create($validated);
        return response()->json($offer, 201);
    }

    public function update(Request $request, int|string $id)
    {
        $offer = Offer::findOrFail($id);

        $validated = $request->validate([
            'offer_name' => 'sometimes|required|string|max:255',
            'from_date' => 'sometimes|required|date',
            'to_date' => 'sometimes|required|date|after_or_equal:from_date',
            'is_merit_based' => 'sometimes|required|boolean',
            'discount_percentage' => 'required_if:is_merit_based,false|nullable|numeric|min:0|max:100',
            'merit_brackets' => 'required_if:is_merit_based,true|nullable|array',
            'merit_brackets.*.from_mark' => 'required_with:merit_brackets|numeric',
            'merit_brackets.*.to_mark' => 'required_with:merit_brackets|numeric',
            'merit_brackets.*.percentage' => 'required_with:merit_brackets|numeric|min:0|max:100',
            'status' => 'sometimes|required|in:Active,Inactive',
        ]);

        $offer->update($validated);
        return response()->json($offer);
    }

    public function destroy(int|string $id)
    {
        $offer = Offer::findOrFail($id);
        $offer->delete();
        return response()->json(['message' => 'Offer deleted successfully']);
    }
}
