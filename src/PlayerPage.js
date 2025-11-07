import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from './supabaseClient';

function PlayerPage() {
  const { sessionId, playerId } = useParams(); // Ambil ID Sesi & Pemain dari URL
  const [session, setSession] = useState(null);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [currentQuestionNumber, setCurrentQuestionNumber] = useState(0);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [loading, setLoading] = useState(true);

  // 1. Ambil data sesi, kuis, dan semua pertanyaan (stabil dengan useCallback)
  const fetchQuizData = useCallback(async (questionNumber) => {
    setLoading(true);

    // Ambil data sesi (termasuk quiz_id)
    const { data: sessionData } = await supabase
      .from('game_sessions')
      .select('*, quizzes(id, name, quiz_id)') // Perlu diperbaiki jika tabel kuis tidak punya kolom quiz_id di dalamnya
      .eq('id', sessionId)
      .single();

    if (!sessionData) {
      setLoading(false);
      return;
    }
    setSession(sessionData);

    // Ambil semua pertanyaan kuis yang terkait
    const { data: questionsData } = await supabase
      .from('questions')
      .select('*')
      .eq('quiz_id', sessionData.quiz_id) // Gunakan quiz_id dari sesi
      .order('id', { ascending: true });

    if (questionsData) {
      setQuizQuestions(questionsData);
      setCurrentQuestionNumber(questionNumber); // Set nomor pertanyaan berdasarkan input
    }

    setLoading(false);
    setHasAnswered(false);
  }, [sessionId]);

  // 2. Realtime dan Initial Fetch
  useEffect(() => {
    // Fungsi untuk mengambil status sesi terbaru saat koneksi pertama
    const getInitialQuestionNumber = async () => {
      const { data: currentSession } = await supabase
        .from('game_sessions')
        .select('current_question')
        .eq('id', sessionId)
        .single();

      if (currentSession) {
          fetchQuizData(currentSession.current_question);
      } else {
          fetchQuizData(0); // Jika gagal, set ke 0
      }
    };
    
    getInitialQuestionNumber(); // Panggil fungsi inisiasi saat komponen dimuat

    // Subscribe ke game_sessions (untuk mendengarkan sinyal UPDATE dari guru)
    const subscription = supabase
      .channel(`game_session_host_${sessionId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'game_sessions', filter: `id=eq.${sessionId}` },
        (payload) => {
          // Ketika Host mengubah current_question:
          const newQuestion = payload.new.current_question;
          
          // HANYA UPDATE JIKA NOMOR PERTANYAAN BENAR-BENAR BERUBAH
          if (newQuestion !== currentQuestionNumber) { 
              setCurrentQuestionNumber(newQuestion);
              setHasAnswered(false); // Buka lagi tombol jawaban
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [sessionId, fetchQuizData, currentQuestionNumber]);

  // 3. Fungsi saat siswa memilih jawaban
  const handleAnswer = async (selectedOption) => {
    if (hasAnswered) return; 
    setHasAnswered(true);

    const currentQ = quizQuestions[currentQuestionNumber - 1];
    if (!currentQ) return; 

    const isCorrect = selectedOption === currentQ.correct_answer;
    let points = isCorrect ? 100 : 0; 

    // Ambil skor pemain saat ini
    const { data: player } = await supabase
        .from('players')
        .select('score')
        .eq('id', playerId)
        .single();
    
    const newScore = player.score + points;

    // Update skor pemain di database (memicu Realtime di HostPage)
    const { error: updateError } = await supabase
      .from('players')
      .update({ score: newScore })
      .eq('id', playerId);

    if (updateError) {
      console.error('Gagal update skor:', updateError);
      alert('Gagal update skor (Cek Policy UPDATE di tabel pemain)'); // Tambahkan alert untuk debugging
    } else {
        alert(isCorrect ? 'Jawaban Benar! +100' : 'Jawaban Salah.');
    }
  };

  // Tampilan Utama
  if (loading) return <h1>Menghubungkan ke Game...</h1>;

  const currentQuestionIndex = currentQuestionNumber - 1;
  const question = quizQuestions[currentQuestionIndex];

  // Tampilan Lobi/Menunggu
  if (currentQuestionNumber === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <h1>Selamat Datang, {session?.quizzes?.name}!</h1>
        <h3>PIN: {session?.game_pin}</h3>
        <p>Menunggu Guru memulai pertanyaan...</p>
      </div>
    );
  }

  // Tampilan Pertanyaan
  if (question && currentQuestionNumber > 0) {
    return (
      <div style={{ textAlign: 'center', padding: '20px' }}>
        <h2>Pertanyaan {currentQuestionNumber}</h2>
        <h1 style={{ marginBottom: '40px' }}>{question.question_text}</h1>
        
        {/* Tombol Jawaban */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          {['a', 'b', 'c', 'd'].map(optionKey => {
            const optionText = question[`option_${optionKey}`];
            if (!optionText) return null; 

            return (
              <button
                key={optionKey}
                onClick={() => handleAnswer(optionKey)}
                disabled={hasAnswered}
                style={{
                  padding: '30px',
                  fontSize: '1.5em',
                  cursor: hasAnswered ? 'not-allowed' : 'pointer',
                  backgroundColor: hasAnswered ? (optionKey === question.correct_answer ? 'lightgreen' : 'lightcoral') : 'lightblue'
                }}
              >
                {optionText}
              </button>
            );
          })}
        </div>
        
        {hasAnswered && <h3 style={{ marginTop: '20px', color: 'green' }}>Jawaban Anda Telah Tercatat.</h3>}
      </div>
    );
  }
  
  // Jika game selesai (atau pertanyaan tidak ditemukan)
  return <h1>Game Selesai! Terima kasih telah bermain.</h1>;
}

export default PlayerPage;