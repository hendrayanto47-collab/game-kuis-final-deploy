import { Link, useNavigate } from 'react-router-dom';
import AdminPage from './AdminPage';
import { supabase } from './supabaseClient';
import { useState, useEffect } from 'react';

function HomePage() {
  const [quizzes, setQuizzes] = useState([]);
  const navigate = useNavigate(); // Ini adalah alat navigasi kita

  // FUNGSI 1: Mengambil data dari tabel 'quizzes'
  async function getQuizzes() {
    const { data, error } = await supabase
      .from('quizzes')
      .select('id, name'); // Ambil hanya ID dan Nama untuk efisiensi

    if (error) {
      console.error('Error mengambil data:', error);
    } else {
      setQuizzes(data);
    }
  }

  // FUNGSI 2: Memulai Game (START GAME)
  async function startGame(quizId) {
    try {
      // 1. Buat PIN acak 6 digit
      const gamePin = Math.floor(100000 + Math.random() * 900000).toString();

      // 2. Simpan sesi game baru ke Supabase
      const { data, error } = await supabase
        .from('game_sessions')
        .insert({
          quiz_id: quizId,
          game_pin: gamePin,
          status: 'waiting',
          current_question: 0
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      // 3. Arahkan guru ke Halaman Host baru
      const newSessionId = data.id;
      alert(`Game berhasil dibuat! PIN: ${gamePin}. Mengarahkan ke lobi...`);
      navigate(`/host/${newSessionId}`);

    } catch (error) {
      alert('Gagal memulai game: ' + error.message);
    }
  }

  // EFFECT: Panggil fungsi getQuizzes() saat halaman pertama kali dibuka
  useEffect(() => {
    getQuizzes();
  }, []);

  // TAMPILAN (RETURN)
  return (
    <div className="App">
      <h1>Selamat Datang di Game Kuis Saya!</h1>
      
      {/* Tombol Siswa Gabung */}
      <Link to="/join" style={{ display: 'block', margin: '15px 0', fontSize: '1.1em' }}>
        [ KLIK SINI UNTUK GABUNG (SEBAGAI SISWA) ]
      </Link>

      {/* 1. Form Admin untuk membuat kuis baru */}
      <AdminPage />

      <h3>Daftar Kuis (Diambil dari Supabase):</h3>
      
      {/* 2. Daftar Kuis yang bisa diklik / dimainkan */}
      {quizzes.length === 0 ? (
        <p>Belum ada kuis. Silakan buat kuis di Supabase!</p>
      ) : (
        <ul>
          {quizzes.map((quiz) => (
            <li key={quiz.id} style={{ display: 'flex', alignItems: 'center', marginBottom: '8px' }}>
              {/* Link untuk meng-edit/tambah soal */}
              <Link to={`/quiz/${quiz.id}`} style={{ marginRight: '15px' }}>
                {quiz.name} (Edit Soal)
              </Link>
              
              {/* Tombol untuk Memulai Game */}
              <button onClick={() => startGame(quiz.id)}>
                Mulai Game
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default HomePage;