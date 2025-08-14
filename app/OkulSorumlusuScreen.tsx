import AsyncStorage from '@react-native-async-storage/async-storage';
import { Camera } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { Router, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useUser } from '../context/UserContext';

type Sandik = {
  sandik_id: number;
  sandik_no: number;
  kayitli_secmen: number;
  kullanilan_oy: number;
  a_partisi: number;
  b_partisi: number;
  c_partisi: number;
  diger: number;
  a_partisi_adi: string;
  b_partisi_adi: string;
  c_partisi_adi: string;
  diger_partisi_adi: string;
  a_logo_url: string;
  b_logo_url: string;
  c_logo_url: string;
  diger_logo_url: string;
};

type OkulWithSandiklar = {
  okul_id: number;
  okul_adi: string;
  sandiklar: Sandik[];
};

function SandikGorevlisiDetails({
  sandik,
  onBack,
  router,
  qrSandikNo,
  tutanakUri,
  setShowImageFullScreen,
}: {
  sandik: Sandik;
  onBack: () => void;
  router: Router;
  qrSandikNo: string | null;
  tutanakUri: string | null;
  setShowImageFullScreen: (value: boolean) => void;
}) {
  const [sandikData, setSandikData] = useState<Sandik>(sandik);
  const [aVote, setAVote] = useState('');
  const [bVote, setBVote] = useState('');
  const [cVote, setCVote] = useState('');
  const [digerVote, setDigerVote] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMessage, setModalMessage] = useState({ title: '', message: '' });
  const [showImageFullScreen, setShowImageFullScreenLocal] = useState(false);
  const { setUser } = useUser();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  const updateVote = async (parti: 'a' | 'b' | 'c' | 'diger', value: string) => {
    if (value.trim() === '') {
      setModalVisible(true);
      setModalMessage({ title: 'Hata', message: 'Lütfen bir sayı giriniz.' });
      return;
    }

    const vote = parseInt(value);
    if (isNaN(vote)) {
      setModalVisible(true);
      setModalMessage({ title: 'Hata', message: 'Lütfen geçerli bir sayı girin.' });
      return;
    }

    try {
      const fieldName = parti === 'diger' ? 'diger' : `${parti}_partisi`;
      const res = await fetch('http://192.168.1.171:3001/api/updateVote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sandik_id: sandikData.sandik_id,
          [fieldName]: vote,
        }),
      });
      const result = await res.json();
      if (res.ok) {
        setModalVisible(true);
        setModalMessage({ title: 'Başarılı', message: result.message });
        setSandikData((prev) => ({
          ...prev,
          [fieldName]: vote,
        }));
        if (parti === 'a') setAVote('');
        if (parti === 'b') setBVote('');
        if (parti === 'c') setCVote('');
        if (parti === 'diger') setDigerVote('');
      } else {
        setModalVisible(true);
        setModalMessage({ title: 'Hata', message: result.message || 'Güncelleme başarısız' });
      }
    } catch (err) {
      setModalVisible(true);
      setModalMessage({ title: 'Hata', message: 'Sunucuya bağlanılamadı' });
      console.error(err);
    }
  };

  const hesaplaVeGuncelleKullanilanOy = async () => {
    const toplam =
      sandikData.a_partisi +
      sandikData.b_partisi +
      sandikData.c_partisi +
      sandikData.diger;

    try {
      const res = await fetch('http://192.168.1.171:3001/api/updateVote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sandik_id: sandikData.sandik_id,
          kullanilan_oy: toplam,
        }),
      });
      const result = await res.json();
      if (res.ok) {
        setModalVisible(true);
        setModalMessage({
          title: 'Başarılı',
          message: `Kullanılan oy başarıyla güncellendi. Toplam oy: ${toplam}`,
        });
        setSandikData((prev) => ({
          ...prev,
          kullanilan_oy: toplam,
        }));
      } else {
        setModalVisible(true);
        setModalMessage({ title: 'Hata', message: result.message || 'Güncelleme başarısız' });
      }
    } catch (err) {
      setModalVisible(true);
      setModalMessage({ title: 'Hata', message: 'Sunucuya bağlanılamadı' });
      console.error(err);
    }
  };

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        onBack();
        setShowImageFullScreen(false);
        setShowImageFullScreenLocal(false);
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [onBack])
  );

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
      <LinearGradient colors={['#4a0e1a', '#6b1e2c', '#8b2f3e']} style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.content}
        >
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.card}>
              <Text style={styles.title}>Sandık No: {sandikData.sandik_no}</Text>
              <View style={styles.infoGrid}>
                <View style={styles.infoCard}>
                  <Text style={styles.itemLabel}>Kayıtlı Seçmen</Text>
                  <Text style={styles.itemValue}>{sandikData.kayitli_secmen}</Text>
                </View>
                <View style={styles.infoCard}>
                  <View style={styles.partyRow}>
                    <Image source={require('./images/gunes.png')} style={styles.partyLogo} />
                    <Text style={styles.itemLabel}>{sandikData.a_partisi_adi}</Text>
                  </View>
                  <Text style={styles.itemValue}>{sandikData.a_partisi}</Text>
                </View>
                <View style={styles.infoCard}>
                  <View style={styles.partyRow}>
                    <Image source={require('./images/bulut.png')} style={styles.partyLogo} />
                    <Text style={styles.itemLabel}>{sandikData.b_partisi_adi}</Text>
                  </View>
                  <Text style={styles.itemValue}>{sandikData.b_partisi}</Text>
                </View>
                <View style={styles.infoCard}>
                  <View style={styles.partyRow}>
                    <Image source={require('./images/yagmur.png')} style={styles.partyLogo} />
                    <Text style={styles.itemLabel}>{sandikData.c_partisi_adi}</Text>
                  </View>
                  <Text style={styles.itemValue}>{sandikData.c_partisi}</Text>
                </View>
                <View style={styles.infoCard}>
                  <View style={styles.partyRow}>
                    <Text style={styles.itemLabel}>{sandikData.diger_partisi_adi || 'Diğer'}</Text>
                  </View>
                  <Text style={styles.itemValue}>{sandikData.diger}</Text>
                </View>
                <View style={styles.infoCard}>
                  <Text style={styles.itemLabel}>Kullanılan Oy</Text>
                  <Text style={styles.itemValue}>{sandikData.kullanilan_oy}</Text>
                </View>
              </View>

              <View style={styles.inputContainer}>
                <View>
                  {qrSandikNo && (
                    <Text style={styles.qrResult}>QR'dan Okunan Sandık No: {qrSandikNo}</Text>
                  )}
                  {tutanakUri && (
                    <TouchableOpacity
                      style={[styles.button, { marginVertical: 12 }]}
                      onPress={() => {
                        setShowImageFullScreen(true);
                        setShowImageFullScreenLocal(true);
                      }}
                      activeOpacity={0.7}
                    >
                      <LinearGradient colors={['#9c2f4b', '#c93f61']} style={styles.buttonGradient}>
                        <Text style={styles.buttonText}>Tutanak Fotoğrafını Görüntüle</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>{sandikData.a_partisi_adi} Oy Güncelle</Text>
                <TextInput
                  placeholder="Sayı girin"
                  placeholderTextColor="#b0a1a8"
                  keyboardType="numeric"
                  value={aVote}
                  onChangeText={setAVote}
                  style={styles.input}
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    if (aVote.trim() !== '') updateVote('a', aVote);
                  }}
                />
                <TouchableOpacity
                  style={styles.button}
                  onPress={() => {
                    if (aVote.trim() !== '') updateVote('a', aVote);
                  }}
                  activeOpacity={0.7}
                >
                  <LinearGradient colors={['#9c2f4b', '#c93f61']} style={styles.buttonGradient}>
                    <Text style={styles.buttonText}>{sandikData.a_partisi_adi} Oyunu Güncelle</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>{sandikData.b_partisi_adi} Oy Güncelle</Text>
                <TextInput
                  placeholder="Sayı girin"
                  placeholderTextColor="#b0a1a8"
                  keyboardType="numeric"
                  value={bVote}
                  onChangeText={setBVote}
                  style={styles.input}
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    if (bVote.trim() !== '') updateVote('b', bVote);
                  }}
                />
                <TouchableOpacity
                  style={styles.button}
                  onPress={() => {
                    if (bVote.trim() !== '') updateVote('b', bVote);
                  }}
                  activeOpacity={0.7}
                >
                  <LinearGradient colors={['#9c2f4b', '#c93f61']} style={styles.buttonGradient}>
                    <Text style={styles.buttonText}>{sandikData.b_partisi_adi} Oyunu Güncelle</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>{sandikData.c_partisi_adi} Oy Güncelle</Text>
                <TextInput
                  placeholder="Sayı girin"
                  placeholderTextColor="#b0a1a8"
                  keyboardType="numeric"
                  value={cVote}
                  onChangeText={setCVote}
                  style={styles.input}
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    if (cVote.trim() !== '') updateVote('c', cVote);
                  }}
                />
                <TouchableOpacity
                  style={styles.button}
                  onPress={() => {
                    if (cVote.trim() !== '') updateVote('c', cVote);
                  }}
                  activeOpacity={0.7}
                >
                  <LinearGradient colors={['#9c2f4b', '#c93f61']} style={styles.buttonGradient}>
                    <Text style={styles.buttonText}>{sandikData.c_partisi_adi} Oyunu Güncelle</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>{sandikData.diger_partisi_adi || 'Diğer'} Oy Güncelle</Text>
                <TextInput
                  placeholder="Sayı girin"
                  placeholderTextColor="#b0a1a8"
                  keyboardType="numeric"
                  value={digerVote}
                  onChangeText={setDigerVote}
                  style={styles.input}
                  returnKeyType="done"
                  onSubmitEditing={() => {
                    if (digerVote.trim() !== '') updateVote('diger', digerVote);
                  }}
                />
                <TouchableOpacity
                  style={styles.button}
                  onPress={() => {
                    if (digerVote.trim() !== '') updateVote('diger', digerVote);
                  }}
                  activeOpacity={0.7}
                >
                  <LinearGradient colors={['#9c2f4b', '#c93f61']} style={styles.buttonGradient}>
                    <Text style={styles.buttonText}>Diğer Oyunu Güncelle</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.button}
                onPress={hesaplaVeGuncelleKullanilanOy}
                activeOpacity={0.7}
              >
                <LinearGradient colors={['#9c2f4b', '#c93f61']} style={styles.buttonGradient}>
                  <Text style={styles.buttonText}>Toplam Oy Hesapla ve Güncelle</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        <Modal
          animationType="fade"
          transparent={true}
          visible={modalVisible}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContainer}>
              <Text style={styles.modalTitle}>{modalMessage.title}</Text>
              <Text style={styles.modalMessage}>{modalMessage.message}</Text>
              <View style={styles.modalButtonContainer}>
                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={() => setModalVisible(false)}
                  activeOpacity={0.7}
                >
                  <LinearGradient
                    colors={['#9c2f4b', '#c93f61']}
                    style={styles.modalButtonGradient}
                  >
                    <Text style={styles.modalButtonText}>Tamam</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal
          animationType="fade"
          transparent={true}
          visible={showImageFullScreen}
          onRequestClose={() => {
            setShowImageFullScreen(false);
            setShowImageFullScreenLocal(false);
          }}
        >
          <TouchableOpacity
            style={styles.fullScreenImageContainer}
            activeOpacity={1}
            onPress={() => {
              setShowImageFullScreen(false);
              setShowImageFullScreenLocal(false);
            }}
          >
            {tutanakUri && (
              <Image
                source={{ uri: tutanakUri }}
                style={styles.fullScreenImage}
                resizeMode="contain"
              />
            )}
          </TouchableOpacity>
        </Modal>
      </LinearGradient>
    </Animated.View>
  );
}

export default function OkulSorumlusuScreen() {
  const { user, setUser } = useUser();
  const router = useRouter();
  const [sandiklar, setSandiklar] = useState<OkulWithSandiklar[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSandik, setSelectedSandik] = useState<Sandik | null>(null);
  const [okulAdi, setOkulAdi] = useState<string>('');
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMessage, setModalMessage] = useState({ title: '', message: '' });
  const [expandedOkullar, setExpandedOkullar] = useState<number[]>([]);
  const [qrSandikNo, setQrSandikNo] = useState<string | null>(null);
  const [tutanakUri, setTutanakUri] = useState<string | null>(null);
  const [showImageFullScreen, setShowImageFullScreen] = useState(false);
  const [tutanakMap, setTutanakMap] = useState<Record<number, string>>({});
  const params = useLocalSearchParams();
  const okulId = params.okulId;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, scaleAnim]);

  useEffect(() => {
    const loadTutanakMap = async () => {
      try {
        const stored = await AsyncStorage.getItem('tutanakMap');
        if (stored) {
          setTutanakMap(JSON.parse(stored));
        }
      } catch (e) {
        console.warn('Tutanak verisi yüklenemedi', e);
      }
    };
    loadTutanakMap();
  }, []);

  const handleSelectSandik = async (sandikId: number) => {
    try {
      const res = await fetch(`http://192.168.1.172:3001/api/sandik/${sandikId}`);
      const data = await res.json();
      if (res.ok) {
        setSelectedSandik(data);
        setTutanakUri(tutanakMap[sandikId] || null);
      } else {
        setModalVisible(true);
        setModalMessage({ title: 'Hata', message: 'Sandık detayı alınamadı.' });
      }
    } catch (err) {
      console.error('Sandık verisi alınamadı:', err);
      setModalVisible(true);
      setModalMessage({ title: 'Hata', message: 'Sandık verisi alınamadı.' });
    }
  };

  const toggleOkul = (okulId: number) => {
    setExpandedOkullar((prev) =>
      prev.includes(okulId) ? prev.filter((id) => id !== okulId) : [...prev, okulId]
    );
  };

  const handleImagePickAndScan = async () => {
    const permissionResult = await Camera.requestCameraPermissionsAsync();
    if (!permissionResult.granted) {
      setModalVisible(true);
      setModalMessage({ title: 'Hata', message: 'Kamera izni reddedildi.' });
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 1,
    });

    if (!result.canceled && result.assets?.length > 0) {
      try {
        const imageUri = result.assets[0].uri;
        const qrResult = await Camera.scanFromURLAsync(imageUri, ['qr']);
        if (qrResult.length > 0) {
          const scannedData = qrResult[0].data;
          setQrSandikNo(scannedData);

          const allSandiklar = sandiklar.flatMap((okul) => okul.sandiklar);
          const found = allSandiklar.find((s: Sandik) => String(s.sandik_id) === String(scannedData));

          if (found) {
            setSelectedSandik(found);
            const newMap = { ...tutanakMap, [found.sandik_id]: imageUri };
            setTutanakMap(newMap);
            await AsyncStorage.setItem('tutanakMap', JSON.stringify(newMap));
            setTutanakUri(imageUri);
          } else {
            setModalVisible(true);
            setModalMessage({
              title: 'Hata',
              message: `QR koddan okunan sandık ID'si (${scannedData}) listede bulunamadı.`,
            });
          }
        } else {
          setModalVisible(true);
          setModalMessage({ title: 'Hata', message: 'QR kod bulunamadı!' });
          setQrSandikNo(null);
          setTutanakUri(null);
        }
      } catch (err) {
        console.error('QR analiz hatası:', err);
        setModalVisible(true);
        setModalMessage({ title: 'Hata', message: 'QR kod analizi başarısız.' });
      }
    }
  };

  useEffect(() => {
    const fetchOkulAdi = async () => {
      if (!okulId) return;
      try {
        const res = await fetch(`http://192.168.1.172:3001/api/okul-sorumlusu/${okulId}`);
        const data = await res.json();
        if (data.okul && data.okul.ad) {
          setOkulAdi(data.okul.ad);
        }
      } catch (err) {
        console.error('Okul adı alınamadı:', err);
        setModalVisible(true);
        setModalMessage({ title: 'Hata', message: 'Okul adı alınamadı.' });
      }
    };

    fetchOkulAdi();
  }, [okulId]);

  useEffect(() => {
    if (!user?.id) return;

    const fetchSandiklar = async () => {
      try {
        setLoading(true);
        const res = await fetch(`http://192.168.1.172:3001/api/okul-sorumlusu-view/${user.id}`);
        const data = await res.json();

        if (data.length > 0) {
          const sortedData = data.map((okul: OkulWithSandiklar) => ({
            ...okul,
            sandiklar: okul.sandiklar.sort((a, b) => a.sandik_no - b.sandik_no),
          }));
          setSandiklar(sortedData);
          setOkulAdi(data[0].okul_adi || '');
        } else {
          setSandiklar([]);
          setOkulAdi('');
        }
      } catch (err) {
        setModalVisible(true);
        setModalMessage({ title: 'Hata', message: 'Sandık bilgileri alınamadı.' });
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchSandiklar();
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (selectedSandik) {
          setSelectedSandik(null);
          setQrSandikNo(null);
          setTutanakUri(null);
          setShowImageFullScreen(false);
          return true;
        } else {
          setModalVisible(true);
          setModalMessage({
            title: 'Çıkış',
            message: 'Çıkmak istediğinize emin misiniz?',
          });
          return true;
        }
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [selectedSandik])
  );

  if (loading) {
    return (
      <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <LinearGradient colors={['#4a0e1a', '#6b1e2c', '#8b2f3e']} style={styles.container}>
          <Text style={styles.loadingText}>Yükleniyor...</Text>
        </LinearGradient>
      </Animated.View>
    );
  }

  if (!user) {
    return (
      <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <LinearGradient colors={['#4a0e1a', '#6b1e2c', '#8b2f3e']} style={styles.container}>
          <Text style={styles.loadingText}>Kullanıcı bulunamadı, lütfen giriş yapınız.</Text>
        </LinearGradient>
      </Animated.View>
    );
  }

  if (selectedSandik) {
    return (
      <SandikGorevlisiDetails
        sandik={selectedSandik}
        onBack={() => {
          setSelectedSandik(null);
          setQrSandikNo(null);
          setTutanakUri(null);
          setShowImageFullScreen(false);
        }}
        router={router}
        qrSandikNo={qrSandikNo}
        tutanakUri={tutanakUri}
        setShowImageFullScreen={setShowImageFullScreen}
      />
    );
  }

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
      <LinearGradient colors={['#4a0e1a', '#6b1e2c', '#8b2f3e']} style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.content}
        >
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.card}>
              <Text style={styles.title}>Hoş geldiniz, {user.name} {user.surname}</Text>
              <Text style={styles.role}>Görev: Okul Sorumlusu</Text>
              <Text style={styles.nameSurname}>Bağlı Okul: {okulAdi || 'Bilinmiyor'}</Text>
              <Text style={styles.info}>Sorumlu olduğunuz sandıklar:</Text>
              <TouchableOpacity
                style={styles.button}
                onPress={handleImagePickAndScan}
                activeOpacity={0.7}
              >
                <LinearGradient colors={['#5e2a4a', '#8b3f6b']} style={styles.buttonGradient}>
                  <Text style={styles.buttonText}>QR ile Sandık Sorgula</Text>
                </LinearGradient>
              </TouchableOpacity>
              {sandiklar.length === 0 && (
                <Text style={styles.itemValue}>Sandık bulunamadı.</Text>
              )}
              {sandiklar.map((okul) => (
                <View key={okul.okul_id}>
                  <TouchableOpacity
                    onPress={() => toggleOkul(okul.okul_id)}
                    style={styles.okulBaslikButton}
                    activeOpacity={0.7}
                  >
                    <LinearGradient colors={['#9c2f4b', '#c93f61']} style={styles.buttonGradient}>
                      <Text style={styles.okulBaslikText}>{okul.okul_adi}</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                  {expandedOkullar.includes(okul.okul_id) && (
                    <View style={styles.sandikListesi}>
                      {okul.sandiklar.map((sandik) => (
                        <TouchableOpacity
                          key={sandik.sandik_id}
                          style={styles.button}
                          onPress={() => handleSelectSandik(sandik.sandik_id)}
                          activeOpacity={0.7}
                        >
                          <LinearGradient colors={['#8b3f2f', '#c95f3f']} style={styles.buttonGradient}>
                            <Text style={styles.buttonText}>{sandik.sandik_no}</Text>
                          </LinearGradient>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              ))}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        <Modal
          animationType="fade"
          transparent={true}
          visible={modalVisible}
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContainer}>
              <Text style={styles.modalTitle}>{modalMessage.title}</Text>
              <Text style={styles.modalMessage}>{modalMessage.message}</Text>
              <View style={styles.modalButtonContainer}>
                {modalMessage.title === 'Çıkış' ? (
                  <>
                    <TouchableOpacity
                      style={styles.modalButton}
                      onPress={() => setModalVisible(false)}
                      activeOpacity={0.7}
                    >
                      <LinearGradient
                        colors={['#e0e1dd', '#c7c8c6']}
                        style={styles.modalButtonGradient}
                      >
                        <Text style={styles.modalButtonText}>Hayır</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.modalButton}
                      onPress={() => {
                        setUser(null);
                        router.replace('/LoginScreen');
                      }}
                      activeOpacity={0.7}
                    >
                      <LinearGradient
                        colors={['#9c2f4b', '#c93f61']}
                        style={styles.modalButtonGradient}
                      >
                        <Text style={styles.modalButtonText}>Evet</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </>
                ) : (
                  <TouchableOpacity
                    style={styles.modalButton}
                    onPress={() => setModalVisible(false)}
                    activeOpacity={0.7}
                  >
                    <LinearGradient
                      colors={['#9c2f4b', '#c93f61']}
                      style={styles.modalButtonGradient}
                    >
                      <Text style={styles.modalButtonText}>Tamam</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        </Modal>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 100,
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#4a0e1a',
    marginBottom: 12,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  role: {
    fontSize: 18,
    color: '#9c2f4b',
    marginBottom: 8,
    textAlign: 'center',
    fontWeight: '500',
  },
  nameSurname: {
    fontSize: 16,
    color: '#4a0e1a',
    marginBottom: 12,
    textAlign: 'center',
    fontWeight: '600',
  },
  info: {
    fontSize: 16,
    color: '#4a0e1a',
    fontWeight: '600',
    marginBottom: 12,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  infoCard: {
    width: '48%',
    backgroundColor: 'rgba(156, 47, 75, 0.1)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  itemLabel: {
    fontSize: 14,
    color: '#4a0e1a',
    fontWeight: '600',
    marginBottom: 4,
  },
  itemValue: {
    fontSize: 16,
    color: '#6b1e2c',
    fontWeight: '500',
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    color: '#4a0e1a',
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: '#4a0e1a',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    marginBottom: 12,
  },
  qrResult: {
    fontSize: 16,
    color: '#6b1e2c',
    marginTop: 12,
    marginBottom: 12,
    textAlign: 'center',
    fontWeight: '500',
  },
  button: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
    marginVertical: 6,
  },
  buttonGradient: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  okulBaslikButton: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
    marginVertical: 6,
  },
  okulBaslikText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  sandikListesi: {
    marginTop: 8,
    marginLeft: 15,
  },
  loadingText: {
    fontSize: 20,
    color: '#ffffff',
    textAlign: 'center',
    marginTop: 20,
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 20,
    padding: 24,
    width: '80%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#4a0e1a',
    marginBottom: 12,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: 16,
    color: '#6b1e2c',
    marginBottom: 24,
    textAlign: 'center',
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  modalButton: {
    flex: 1,
    marginHorizontal: 8,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  modalButtonGradient: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  fullScreenImageContainer: {
    flex: 1,
    backgroundColor: 'black',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenImage: {
    width: '100%',
    height: '100%',
  },
  partyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  partyLogo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 4,
  },
  logoPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
});