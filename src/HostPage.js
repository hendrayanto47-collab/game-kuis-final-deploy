import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from './supabaseClient';

function HostPage() {
  const { id } = useParams(); // ID Sesi Game dari URL
  const [session, setSession] = useState(null);
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);

  // 1. Ambil data sesi (PIN) dan pemain (Dibungkus useCallback agar stabil)
  const fetchSessionAndPlayers = useCallback(async () => {
    // Ambil data sesi (untuk PIN dan ID Kuis)
    const { data: sessionData, error: sessionError } = await supabase
      .from('game_sessions')
      .select('*, quizzes(name)') // Ambil nama kuis juga
      .eq('id', id)
      .single();

    if (sessionError) {
      console.error('Error mengambil sesi:', sessionError);
      setLoading(false);
      return;
    }

    setSession(sessionData);

    // Ambil data pemain
    const { data: playersData, error: playersError } = await supabase
      .from('players')
      .select('id, nickname, score') // Ambil hanya kolom yang relevan
      .eq('session_id', id)
      .order('score', { ascending: false }); // Urutkan berdasarkan skor

    if (playersError) {
      console.error('Error mengambil pemain:', playersError);
    } else {
      setPlayers(playersData);
    }

    setLoading(false);
  }, [id]);

  // Fungsi ini dipanggil saat Guru mengklik tombol 'Mulai Pertanyaan'
  const handleNextQuestion = async () => {
      if (loading || !session) return;
      
      const nextQuestion = session.current_question + 1;
      
      // 1. Update session di Supabase: Pindah ke pertanyaan berikutnya
      const { error } = await supabase
          .from('game_sessions')
          .update({ 
              current_question: nextQuestion,
              status: 'active'
          })
          .eq('id', id); // Update sesi yang sedang aktif ini
          
      if (error) {
          alert('Gagal memulai pertanyaan: ' + error.message);
      } else {
          console.log(`Pindah ke Pertanyaan ke-${nextQuestion}`);
          // Realtime akan otomatis memicu fetchSessionAndPlayers dan PlayerPage
      }
  };


  // 2. Gunakan Realtime untuk update pemain secara instan
  useEffect(() => {
    fetchSessionAndPlayers(); // Ambil data saat pertama load

    // Subscribe ke tabel 'players' (setiap ada yang bergabung/skor berubah)
    const subscriptionPlayers = supabase
      .channel(`game_session_players_${id}`) // Channel unik per game
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'players', filter: `session_id=eq.${id}` },
        (payload) => {
          // Ketika ada perubahan (pemain baru/skor baru), muat ulang data
          fetchSessionAndPlayers();
        }
      )
      .subscribe();
      
    // Subscribe ke tabel 'game_sessions' (untuk update jika ada perubahan dari tempat lain)
    const subscriptionSession = supabase
        .channel(`game_session_update_${id}`)
        .on(
            'postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'game_sessions', filter: `id=eq.${id}` },
            (payload) => {
                fetchSessionAndPlayers();
            }
        )
        .subscribe();


    // Cleanup function: Lepaskan channel saat komponen dilepas
    return () => {
      supabase.removeChannel(subscriptionPlayers);
      supabase.removeChannel(subscriptionSession);
    };
  }, [id, fetchSessionAndPlayers]); // Tambahkan fetchSessionAndPlayers ke dependensi

  if (loading) return <h1>Loading Lobi...</h1>;
  if (!session) return <h1>Sesi Game Tidak Ditemukan.</h1>;

  // Tampilan
  return (
    <div style={{ textAlign: 'center', padding: '20px' }}>
      <h1>LOBI GAME: {session.quizzes.name}</h1>
      
      <div style={{ border: '2px solid green', padding: '15px', display: 'inline-block' }}>
        <h2>PIN GAME: <span style={{ color: 'red', fontSize: '2.5em' }}>{session.game_pin}</span></h2>
      </div>
      
      {session.current_question > 0 && <h3>Pertanyaan Saat Ini: {session.current_question}</h3>}
      
      <h3>Pemain Bergabung: {players.length}</h3>
      
      {/* Tombol Mulai/Lanjut */}
      <button 
        onClick={handleNextQuestion} 
        disabled={loading}
        style={{ marginTop: '20px', padding: '10px 20px', cursor: loading ? 'not-allowed' : 'pointer' }}
      >
        Mulai Pertanyaan {session.current_question === 0 ? 'Pertama' : 'Berikutnya'} &rarr;
      </button>
      
      <hr style={{ marginTop: '30px', marginBottom: '30px' }} />

      {/* Daftar Pemain dan Skor */}
      {players.length > 0 ? (
        <ul style={{ listStyleType: 'none', padding: 0 }}>
          {players.map((p) => (
            <li key={p.id} style={{ 
              borderBottom: '1px solid #eee', 
              padding: '10px', 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              backgroundColor: p.score > 0 ? '#f0fff0' : 'transparent'
            }}>
              <strong>{p.nickname}</strong>
              <span>Skor: {p.score}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p>Menunggu pemain...</p>
      )}
    </div>
  );
}

export default HostPage;