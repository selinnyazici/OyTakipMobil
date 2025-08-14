const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();


app.use(cors());
app.use(express.json());


const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'secim',
  password: 'Selin53715',
  port: 5432,
});


app.post('/api/login', async (req, res) => {
  const { phone, password } = req.body;

  try {
    const result = await pool.query(
      'SELECT * FROM users WHERE phone = $1 AND passwords = $2',
      [phone, password]
    );
    const user = result.rows[0];

    if (!user) return res.status(401).json({ message: 'Telefon veya şifre yanlış' });
    if (![1, 2, 3].includes(user.role_id)) {
      return res.status(403).json({ message: 'Yetki bulunamadı' });
    }

    res.json({
      message: 'Giriş başarılı',
      user: {
        id: user.id,
        phone: user.phone,
        name: user.isim || '',
        surname: user.soyisim || '',
        role: user.role_id,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Sunucu hatası' });
  }
});


app.post('/api/updateVote', async (req, res) => {
  const { sandik_id, a_partisi, b_partisi, c_partisi, diger, kullanilan_oy } = req.body;
  console.log('📦 Gelen veri:', req.body);

  try {
  
    const updates = [];
    const values = [];
    let idx = 1;

    if (a_partisi !== undefined) {
      updates.push(`a_partisi = $${idx++}`);
      values.push(a_partisi);
    }
    if (b_partisi !== undefined) {
      updates.push(`b_partisi = $${idx++}`);
      values.push(b_partisi);
    }
    if (c_partisi !== undefined) {
      updates.push(`c_partisi = $${idx++}`);
      values.push(c_partisi);
    }
    if (diger !== undefined) {
      updates.push(`diger = $${idx++}`);
      values.push(diger);
    }
    if (kullanilan_oy !== undefined) {
      updates.push(`kullanilan_oy = $${idx++}`);
      values.push(kullanilan_oy);
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: 'Güncellenecek veri bulunamadı.' });
    }

    values.push(sandik_id); 
    const query = `UPDATE sandik_sonuclari SET ${updates.join(', ')} WHERE sandik_id = $${idx}`;
    await pool.query(query, values);

    res.json({ message: 'Oylar başarıyla güncellendi.' });
  } catch (err) {
    console.error('Güncelleme hatası:', err);
    res.status(500).json({ message: 'Sunucu hatası' });
  }
});



app.get('/api/profile/:userId', async (req, res) => {
  const userId = req.params.userId;
  try {
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Profil alınamadı' });
  }
});


app.get('/api/sandik-gorevlisi/:userId', async (req, res) => {
  const userId = req.params.userId;
  try {
    const viewResult = await pool.query(
      'SELECT * FROM sandik_sorumlusu_view WHERE user_id = $1',
      [userId]
    );

    if (viewResult.rows.length === 0) {
      return res.status(404).json({ message: 'Bu kullanıcıya ait sandık bulunamadı.' });
    }

    res.json(viewResult.rows); 
  } catch (err) {
    console.error('Sandık görevlisi verisi alınamadı:', err);
    res.status(500).json({ message: 'Sunucu hatası' });
  }
});

app.get('/api/sandik-detay/:value', async (req, res) => {
  const value = req.params.value;

  try {
    const result = await pool.query(
      `SELECT * FROM sandik_sorumlusu_view WHERE sandik_no = $1 OR sandik_id = $1`,
      [value]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Sandık bulunamadı' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Sandık detay hatası:', err);
    res.status(500).json({ message: 'Sunucu hatası' });
  }
});





app.get('/api/okul-sorumlusu/:okulId', async (req, res) => {
  try {
    const okul = await pool.query('SELECT * FROM okullar WHERE id = $1', [req.params.okulId]);
    const sandiklar = await pool.query('SELECT * FROM sandik_sonuclari WHERE okul_id = $1', [req.params.okulId]);
    res.json({ okul: okul.rows[0], sandiklar: sandiklar.rows });
    
  } catch (err) {
    res.status(500).json({ message: 'Okul verileri alınamadı' });
  }
});


app.get('/api/okul-sorumlusu-view/:userId', async (req, res) => {
  const userId = req.params.userId;

  try {
  
    const viewResult = await pool.query(
      'SELECT * FROM okul_sorumlusu_view WHERE user_id = $1',
      [userId]
    );

    if (viewResult.rows.length === 0) {
      return res.status(404).json({ message: 'Bu kullanıcıya ait veri bulunamadı.' });
    }

    const okulIds = [...new Set(viewResult.rows.map(row => row.okul_id))];

 
    const okulResult = await pool.query(
      'SELECT id, ad FROM okullar WHERE id = ANY($1::int[])',
      [okulIds]
    );

    const okulMap = okulResult.rows.reduce((acc, okul) => {
      acc[okul.id] = okul.ad;
      return acc;
    }, {});


    const sandikMap = {};
    viewResult.rows.forEach(sandik => {
      if (!sandikMap[sandik.okul_id]) sandikMap[sandik.okul_id] = [];
      sandikMap[sandik.okul_id].push(sandik);
    });


    const groupedData = okulIds.map(okulId => ({
      okul_id: okulId,
      okul_adi: okulMap[okulId] || 'Bilinmiyor',
      sandiklar: sandikMap[okulId] || [],
    }));

    res.json(groupedData);

  } catch (err) {
    console.error('Okul sorumlusu verisi alınamadı:', err);
    res.status(500).json({ message: 'Sunucu hatası' });
  }
});




app.get('/api/sandik/:sandikId', async (req, res) => {
  const { sandikId } = req.params;
  try {
    const result = await pool.query(
      'SELECT * FROM okul_sorumlusu_view WHERE sandik_id = $1',
      [sandikId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Sandık bulunamadı' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Sandık detayı alınamadı:', err);
    res.status(500).json({ message: 'Sunucu hatası' });
  }
});

app.get('/api/ilce-sorumlusu/:userId', async (req, res) => {
  try {
    const userId = req.params.userId;


    const viewResult = await pool.query(
      'SELECT * FROM ilce_sorumlusu_view WHERE user_id = $1',
      [userId]
    );

    if (viewResult.rows.length === 0) {
      return res.status(404).json({ message: 'Bu kullanıcıya ait veri bulunamadı.' });
    }


    const ilceId = viewResult.rows[0].ilce_id;
    const ilceResult = await pool.query('SELECT isim FROM ilceler WHERE id = $1', [ilceId]);

    if (ilceResult.rows.length === 0) {
      return res.status(404).json({ message: 'İlçe bulunamadı.' });
    }
    const ilceAdi = ilceResult.rows[0].isim;

    const okulIdler = [...new Set(viewResult.rows.map(row => row.okul_id))];


    const okulResult = await pool.query(
      'SELECT id, ad FROM okullar WHERE id = ANY($1::int[])',
      [okulIdler]
    );


    const okulMap = okulResult.rows.reduce((acc, okul) => {
      acc[okul.id] = okul.ad;
      return acc;
    }, {});


    const sandikResult = await pool.query(
      'SELECT * FROM sandik_sonuclari WHERE okul_id = ANY($1::int[])',
      [okulIdler]
    );


    const sandikMap = sandikResult.rows.reduce((acc, sandik) => {
      if (!acc[sandik.okul_id]) acc[sandik.okul_id] = [];
      acc[sandik.okul_id].push(sandik);
      return acc;
    }, {});

    const enrichedData = viewResult.rows.map(row => ({
      ...row,
      ilce_adi: ilceAdi,
      okul_adi: okulMap[row.okul_id] || 'Bilinmiyor',
      sandiklar: sandikMap[row.okul_id] || [],   
    }));

    res.json(enrichedData);
  } catch (error) {
    console.error('İlçe sorumlusu verisi alınamadı:', error);
    res.status(500).json({ message: 'İlçe ve okul bilgileri alınamadı' });
  }
});

app.get('/api/ilce-sandik/:sandikId', async (req, res) => {
  const { sandikId } = req.params;
  try {
    const result = await pool.query(
      'SELECT * FROM ilce_sorumlusu_view WHERE sandik_id = $1',
      [sandikId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Sandık bulunamadı' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Sandık detayı alınamadı (ilce_sorumlusu_view):', err);
    res.status(500).json({ message: 'Sunucu hatası' });
  }
});

app.get('/api/ilce/:ilceId', async (req, res) => {
  try {
    const ilceId = req.params.ilceId;
    const ilceResult = await pool.query('SELECT isim FROM ilceler WHERE id = $1', [ilceId]);

    if (ilceResult.rows.length === 0) {
      return res.status(404).json({ message: 'İlçe bulunamadı.' });
    }

    res.json({ name: ilceResult.rows[0].isim });
  } catch (error) {
    console.error('İlçe adı alınamadı:', error);
    res.status(500).json({ message: 'İlçe adı alınamadı.' });
  }
});

app.listen(3001, () => {
    console.log('✅ Backend 3001 portunda çalışıyor');
});