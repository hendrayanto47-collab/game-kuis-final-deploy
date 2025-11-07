import React, { useState } from 'react';
import { supabase } from './supabaseClient';
import { useNavigate } from 'react-router-dom';

function JoinPage() {
  // PASTIKAN SEMUA STATE DAN HOOK DI BAWAH INI BERADA TEPAT DI AWAL FUNGSI:
  const [pin, setPin] = useState('');
  const [nickname, setNickname] = useState('');
  const navigate = useNavigate();

  // Fungsi untuk bergabung ke game
  const handleJoinGame = async (e) => {
    e.preventDefault();
    
    // 1. Cek apakah PIN game ada dan statusnya 'waiting'
    const { data: sessionData, error: sessionError } = await supabase
      .from('game_sessions')
      .select('id, quiz_id, status')
      .eq('game_pin', pin)
      .single();
    
    // Tambahkan pengecekan status di sini
    if (sessionError || !sessionData || sessionData.status !== 'waiting') {
      alert('PIN Game tidak valid atau game sudah dimulai/selesai!');
      return;
    }

    // 2. Jika PIN valid dan game belum dimulai, daftarkan pemain
    const { data: playerData, error: playerError } = await supabase
      .from('players')
      .insert({
        session_id: sessionData.id,
        nickname: nickname,
        score: 0, // Skor awal selalu 0
      })
      .select()
      .single();

    if (playerError) {
      alert('Gagal bergabung. Coba nama panggilan lain.');
      return;
    }

    alert(`Selamat datang, ${nickname}! Anda berhasil bergabung.`);
    
    // 3. Arahkan siswa ke Halaman Menunggu Pertanyaan (player page)
    navigate(`/player/${sessionData.id}/${playerData.id}`);
  };

  return (
    <div style={{ textAlign: 'center', padding: '50px' }}>
      <h1>Gabung ke Game</h1>
      <form onSubmit={handleJoinGame} style={{ display: 'inline-block', border: '1px solid #ddd', padding: '20px' }}>
        <label>Masukkan PIN Game:</label><br />
        <input 
          type="text" 
          value={pin} 
          onChange={(e) => setPin(e.target.value)} 
          required 
          maxLength="6"
          style={{ padding: '8px', margin: '10px', fontSize: '1.2em' }}
        /><br />
        
        <label>Nama Panggilan:</label><br />
        <input 
          type="text" 
          value={nickname} 
          onChange={(e) => setNickname(e.target.value)} 
          required 
          style={{ padding: '8px', margin: '10px', fontSize: '1.2em' }}
        /><br />
        
        <button type="submit" style={{ padding: '10px 20px', marginTop: '15px' }}>
          Gabung &rarr;
        </button>
      </form>
    </div>
  );
}

export default JoinPage;