import { useState } from 'react';
import { supabase } from './supabaseClient'; // Mengambil koneksi yang sama

function AdminPage() {
  const [quizName, setQuizName] = useState(''); // Menyimpan nama kuis yang diketik
  const [loading, setLoading] = useState(false); // Status loading tombol

  // Fungsi ini dijalankan saat tombol "Simpan Kuis" diklik
  async function handleSimpanKuis(e) {
    e.preventDefault(); // Mencegah halaman reload
    setLoading(true);

    // Kirim data ke tabel 'quizzes' di Supabase
    const { error } = await supabase
      .from('quizzes')
      .insert({ name: quizName }); // 'name' adalah nama kolom di Supabase

    setLoading(false);

    if (error) {
      alert('Gagal menyimpan: ' + error.message);
    } else {
      alert('Kuis berhasil disimpan!');
      setQuizName(''); // Kosongkan kotak input setelah berhasil
      // Kita tambahkan ini agar daftar kuis di App.js otomatis update
      window.location.reload(); 
    }
  }

  return (
    <div style={{ border: '1px solid black', padding: '10px', marginTop: '20px' }}>
      <h2>Halaman Admin: Buat Kuis Baru</h2>
      <form onSubmit={handleSimpanKuis}>
        <label>Nama Kuis Baru:</label>
        <input 
          type="text"
          value={quizName}
          onChange={(e) => setQuizName(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Menyimpan...' : 'Simpan Kuis'}
        </button>
      </form>
    </div>
  );
}

export default AdminPage;