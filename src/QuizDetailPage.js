import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom'; // useParams untuk ambil ID dari URL
import { supabase } from './supabaseClient';

function QuizDetailPage() {
  const { id } = useParams(); // 1. Mengambil 'id' kuis dari URL
  const [quiz, setQuiz] = useState(null); // Menyimpan info kuis (nama)
  const [questions, setQuestions] = useState([]); // Menyimpan daftar pertanyaan
  const [loading, setLoading] = useState(true);

  // State untuk form pertanyaan baru
  const [questionText, setQuestionText] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [optionD, setOptionD] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('a'); // Default 'a'

  // 2. Fungsi untuk mengambil data kuis dan pertanyaannya
  async function fetchQuizData() {
    setLoading(true);
    
    // Ambil nama kuis dari tabel 'quizzes'
    const { data: quizData, error: quizError } = await supabase
      .from('quizzes')
      .select('name')
      .eq('id', id) // 'eq' artinya 'equals' (sama dengan)
      .single(); // .single() karena kita hanya ambil 1 kuis

    if (quizError) {
      console.error('Error ambil nama kuis:', quizError);
    } else {
      setQuiz(quizData);
    }

    // Ambil pertanyaan dari tabel 'questions'
    const { data: questionsData, error: questionsError } = await supabase
      .from('questions')
      .select('*')
      .eq('quiz_id', id); // Ambil yang quiz_id-nya = id dari URL

    if (questionsError) {
      console.error('Error ambil pertanyaan:', questionsError);
    } else {
      setQuestions(questionsData);
    }
    
    setLoading(false);
  }

  // 3. Jalankan fungsi fetchQuizData() saat halaman pertama kali dibuka
  useEffect(() => {
    fetchQuizData();
  }, [id]); // [id] berarti fungsi ini akan dijalankan ulang jika 'id' di URL berubah

  // 4. Fungsi untuk menyimpan pertanyaan baru
  async function handleSimpanPertanyaan(e) {
    e.preventDefault();
    
    const { error } = await supabase
      .from('questions')
      .insert({
        quiz_id: id, // Masukkan ke kuis yang benar
        question_text: questionText,
        option_a: optionA,
        option_b: optionB,
        option_c: optionC,
        option_d: optionD,
        correct_answer: correctAnswer
      });

    if (error) {
      alert('Gagal menyimpan pertanyaan: ' + error.message);
    } else {
      alert('Pertanyaan baru berhasil disimpan!');
      // Kosongkan form dan muat ulang data pertanyaan
      setQuestionText('');
      setOptionA('');
      setOptionB('');
      setOptionC('');
      setOptionD('');
      // Memuat ulang data baru
      fetchQuizData(); 
    }
  }

  if (loading) {
    return <p>Loading data kuis...</p>;
  }

  if (!quiz) {
    return <p>Kuis tidak ditemukan.</p>;
  }

  // 5. Tampilan Halaman
  return (
    <div>
      {/* Tombol kembali ke Halaman Utama */}
      <Link to="/">&larr; Kembali ke Daftar Kuis</Link>
      
      <h1>{quiz.name}</h1>
      <p>ID Kuis: {id}</p>

      <hr />

      {/* Daftar Pertanyaan yang Sudah Ada */}
      <h3>Daftar Pertanyaan:</h3>
      {questions.length === 0 ? (
        <p>Belum ada pertanyaan untuk kuis ini.</p>
      ) : (
        <ol>
          {questions.map((q) => (
            <li key={q.id}>
              <strong>{q.question_text}</strong> (Jawaban: {q.correct_answer})
            </li>
          ))}
        </ol>
      )}

      <hr />

      {/* Formulir untuk Menambah Pertanyaan Baru */}
      <h3>Tambah Pertanyaan Baru:</h3>
      <form onSubmit={handleSimpanPertanyaan}>
        <div>
          <label>Teks Pertanyaan:</label><br />
          <input type="text" value={questionText} onChange={(e) => setQuestionText(e.target.value)} required />
        </div>
        <div>
          <label>Pilihan A:</label><br />
          <input type="text" value={optionA} onChange={(e) => setOptionA(e.target.value)} />
        </div>
        <div>
          <label>Pilihan B:</label><br />
          <input type="text" value={optionB} onChange={(e) => setOptionB(e.target.value)} />
        </div>
        <div>
          <label>Pilihan C:</label><br />
          <input type="text" value={optionC} onChange={(e) => setOptionC(e.target.value)} />
        </div>
        <div>
          <label>Pilihan D:</label><br />
          <input type="text" value={optionD} onChange={(e) => setOptionD(e.target.value)} />
        </div>
        <div>
          <label>Jawaban Benar:</label><br />
          <select value={correctAnswer} onChange={(e) => setCorrectAnswer(e.target.value)}>
            <option value="a">A</option>
            <option value="b">B</option>
            <option value="c">C</option>
            <option value="d">D</option>
          </select>
        </div>
        <br />
        <button type="submit">Simpan Pertanyaan</button>
      </form>
    </div>
  );
}

export default QuizDetailPage;