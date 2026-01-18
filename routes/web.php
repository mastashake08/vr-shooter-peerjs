<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Laravel\Fortify\Features;

Route::get('/', function () {
    return Inertia::render('Welcome', [
        'canRegister' => Features::enabled(Features::registration()),
        'peerId' => session('peer_id'),
        'matchedPeerId' => session('matched_peer_id'),
        'isSearching' => session('is_searching', false),
    ]);
})->name('home');

Route::get('dashboard', function () {
    return Inertia::render('Dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

Route::get('lobby', function () {
    return Inertia::render('Lobby', [
        'peerId' => session('peer_id'),
        'matchedPeerId' => session('matched_peer_id'),
        'isSearching' => session('is_searching', false),
    ]);
})->name('lobby');

Route::post('lobby/search', function () {
    // Generate unique peer ID for this session
    $peerId = 'peer_'.uniqid();
    session(['peer_id' => $peerId, 'is_searching' => true]);
    
    // TODO: Implement matchmaking logic
    // For now, just set searching state
    
    return back();
})->name('lobby.search');

Route::post('lobby/connect', function () {
    $targetPeerId = request('targetPeerId');
    
    if (!$targetPeerId) {
        return back()->withErrors(['targetPeerId' => 'Peer ID is required']);
    }
    
    // Generate peer ID if not exists
    if (!session('peer_id')) {
        $peerId = 'peer_'.uniqid();
        session(['peer_id' => $peerId]);
    }
    
    // Set matched peer ID
    session([
        'matched_peer_id' => $targetPeerId,
        'is_searching' => false,
    ]);
    
    return back();
})->name('lobby.connect');

Route::post('lobby/cancel', function () {
    session(['is_searching' => false]);
    return back();
})->name('lobby.cancel');

Route::get('game', function () {
    return Inertia::render('Game', [
        'myPeerId' => session('peer_id'),
        'opponentPeerId' => session('matched_peer_id'),
    ]);
})->name('game');

require __DIR__.'/settings.php';
