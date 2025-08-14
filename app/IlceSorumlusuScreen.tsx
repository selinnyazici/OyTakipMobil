import AsyncStorage from '@react-native-async-storage/async-storage';
import { Camera } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
  a_logo_url?: string;
  b_logo_url?: string;
  c_logo_url?: string;
  diger_logo_url?: string;
};

type OkulSandik = Sandik & {
  okul_adi: string;
  okul_id: number;
  ilce_adi: string;
};

type User = {
  id: number;
  name: string;
  surname: string;
  role: number;
};

function OkulSorumlusuSandikDetay({
  sandik,
  onBack,
  qrSandikNo,
  tutanakUri,
}: {
  sandik: Sandik;
  onBack: () => void;
  qrSandikNo: string | null;
  tutanakUri: string | null;
}) {
  const [sandikData, setSandikData] = useState<Sandik>(sandik);
  const [aVote, setAVote] = useState('');
  const [bVote, setBVote] = useState('');
  const [cVote, setCVote] = useState('');
  const [digerVote, setDigerVote] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMessage, setModalMessage] = useState<{ title: string; message: string }>({ title: '', message: '' });
  const [showImageFullScreen, setShowImageFullScreen] = useState(false);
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
  }, []);

  const updateVote = async (parti: 'a' | 'b' | 'c' | 'diger', value: string) => {
    const vote = parseInt(value);
    if (isNaN(vote)) {
      setModalMessage({ title: 'Hata', message: 'Lütfen geçerli bir sayı girin.' });
      setModalVisible(true);
      return;
    }

    try {
      const fieldName = parti === 'diger' ? 'diger' : `${parti}_partisi`;
      const res = await fetch('http://192.168.1.172:3001/api/updateVote', {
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
      console.error('updateVote error:', err);
    }
  };

  const updateKullanilanOy = async () => {
    const toplam = sandikData.a_partisi + sandikData.b_partisi + sandikData.c_partisi + sandikData.diger;

    try {
      const res = await fetch('http://192.168.1.172:3001/api/updateVote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sandik_id: sandikData.sandik_id,
          kullanilan_oy: toplam,
        }),
      });

      const json = await res.json();

      if (res.ok) {
        setModalMessage({ title: 'Başarılı', message: `Güncelleme başarılı\nToplam oy: ${toplam}` });
        setModalVisible(true);
        setSandikData((prev) => ({ ...prev, kullanilan_oy: toplam }));
      } else {
        setModalMessage({ title: 'Hata', message: json.message || 'Güncelleme başarısız' });
        setModalVisible(true);
      }
    } catch {
      setModalMessage({ title: 'Hata', message: 'Sunucuya bağlanılamadı' });
      setModalVisible(true);
    }
  };

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        onBack();
        setShowImageFullScreen(false);
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [onBack])
  );

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
      <LinearGradient colors={['#4a0e1a', '#6b1e2c', '#8b2f3e']} style={styles.container}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.content}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.card}>
              <Text style={styles.title}>Sandık No: {sandikData.sandik_no}</Text>
              <View style={styles.infoGrid}>
                <View style={styles.infoCard}>
                  <Text style={styles.itemLabel}>Kayıtlı Seçmen</Text>
                  <Text style={styles.itemValue}>{sandikData.kayitli_secmen}</Text>
                </View>
                <View style={styles.infoCard}>
                  <Text style={styles.itemLabel}>Kullanılan Oy</Text>
                  <Text style={styles.itemValue}>{sandikData.kullanilan_oy}</Text>
                </View>
                <View style={styles.infoCard}>
                  <View style={styles.partyRow}>
                    {sandikData.a_logo_url ? (
                      <Image source={require('./images/gunes.png')} style={styles.partyLogo} />
                    ) : (
                      <View style={styles.logoPlaceholder} />
                    )}
                    <Text style={styles.itemLabel}>{sandikData.a_partisi_adi}</Text>
                  </View>
                  <Text style={styles.itemValue}>{sandikData.a_partisi}</Text>
                </View>
                <View style={styles.infoCard}>
                  <View style={styles.partyRow}>
                    {sandikData.b_logo_url ? (
                      <Image source={require('./images/bulut.png')} style={styles.partyLogo} />
                    ) : (
                      <View style={styles.logoPlaceholder} />
                    )}
                    <Text style={styles.itemLabel}>{sandikData.b_partisi_adi}</Text>
                  </View>
                  <Text style={styles.itemValue}>{sandikData.b_partisi}</Text>
                </View>
                <View style={styles.infoCard}>
                  <View style={styles.partyRow}>
                    {sandikData.c_logo_url ? (
                      <Image source={require('./images/yagmur.png')} style={styles.partyLogo} />
                    ) : (
                      <View style={styles.logoPlaceholder} />
                    )}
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
              </View>

              <View style={styles.inputContainer}>
                {qrSandikNo && (
                  <Text style={styles.qrResult}>QR'dan Okunan Sandık No: {qrSandikNo}</Text>
                )}
                {tutanakUri && (
                  <TouchableOpacity
                    style={styles.button}
                    onPress={() => setShowImageFullScreen(true)}
                    activeOpacity={0.7}
                  >
                    <LinearGradient colors={['#9c2f4b', '#c93f61']} style={styles.buttonGradient}>
                      <Text style={styles.buttonText}>Tutanak Fotoğrafını Görüntüle</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                )}
              </View>

              {['a', 'b', 'c', 'diger'].map((parti) => {
                const partiAdi =
                  parti === 'a'
                    ? sandikData.a_partisi_adi
                    : parti === 'b'
                    ? sandikData.b_partisi_adi
                    : parti === 'c'
                    ? sandikData.c_partisi_adi
                    : sandikData.diger_partisi_adi || 'Diğer';

                const inputValue =
                  parti === 'a' ? aVote : parti === 'b' ? bVote : parti === 'c' ? cVote : digerVote;

                const setInputValue =
                  parti === 'a'
                    ? setAVote
                    : parti === 'b'
                    ? setBVote
                    : parti === 'c'
                    ? setCVote
                    : setDigerVote;

                return (
                  <View key={parti} style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>{partiAdi} Oy Güncelle</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Sayı girin"
                      placeholderTextColor="#b0a1a8"
                      keyboardType="numeric"
                      value={inputValue}
                      onChangeText={setInputValue}
                      onSubmitEditing={() => updateVote(parti as any, inputValue)}
                      returnKeyType="done"
                    />
                    <TouchableOpacity
                      style={styles.button}
                      onPress={() => updateVote(parti as any, inputValue)}
                      activeOpacity={0.7}
                    >
                      <LinearGradient colors={['#9c2f4b', '#c93f61']} style={styles.buttonGradient}>
                        <Text style={styles.buttonText}>{partiAdi} Oyunu Güncelle</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                );
              })}

              <TouchableOpacity
                style={styles.button}
                onPress={updateKullanilanOy}
                activeOpacity={0.7}
              >
                <LinearGradient colors={['#9c2f4b', '#c93f61']} style={styles.buttonGradient}>
                  <Text style={styles.buttonText}>Toplam Oy Hesapla ve Güncelle</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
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
          onRequestClose={() => setShowImageFullScreen(false)}
        >
          <TouchableOpacity
            style={styles.fullScreenImageContainer}
            activeOpacity={1}
            onPress={() => setShowImageFullScreen(false)}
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

export default function IlceSorumlusuScreen() {
  const { user, setUser } = useUser() as { user: User | null; setUser: (user: User | null) => void };
  const router = useRouter();
  const [data, setData] = useState<OkulSandik[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSandik, setSelectedSandik] = useState<Sandik | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMessage, setModalMessage] = useState<{ title: string; message: string }>({ title: '', message: '' });
  const [openOkulIds, setOpenOkulIds] = useState<{ [key: number]: boolean }>({});
  const [qrSandikNo, setQrSandikNo] = useState<string | null>(null);
  const [tutanakUri, setTutanakUri] = useState<string | null>(null);
  const heightAnims = useRef<{ [key: number]: Animated.Value }>({}).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const [tutanakMap, setTutanakMap] = useState<Record<number, string>>({});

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
  }, []);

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

  const handleImagePickAndScan = async () => {
    const permissionResult = await Camera.requestCameraPermissionsAsync();
    if (!permissionResult.granted) {
      setModalMessage({ title: 'Hata', message: 'Kamera izni reddedildi.' });
      setModalVisible(true);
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

          const found = data.find((s) => String(s.sandik_id) === String(scannedData));
          if (found) {
            setSelectedSandik(found);
            const newMap = { ...tutanakMap, [found.sandik_id]: imageUri };
            setTutanakMap(newMap);
            await AsyncStorage.setItem('tutanakMap', JSON.stringify(newMap));
          } else {
            setModalMessage({
              title: 'Hata',
              message: `QR koddan okunan sandık ID'si (${scannedData}) listede bulunamadı.`,
            });
            setModalVisible(true);
          }
        } else {
          setModalMessage({ title: 'Hata', message: 'QR kod bulunamadı!' });
          setModalVisible(true);
          setQrSandikNo(null);
        }
      } catch (err) {
        console.error('QR analiz hatası:', err);
        setModalMessage({ title: 'Hata', message: 'QR kod analizi başarısız.' });
        setModalVisible(true);
      }
    }
  };

  useEffect(() => {
    if (!user?.id) return;
    setLoading(true);
    fetch(`http://192.168.1.172:3001/api/ilce-sorumlusu/${user.id}`)
      .then((res) => {
        if (!res.ok) throw new Error('Veri alınamadı');
        return res.json();
      })
      .then((json: OkulSandik[]) => {
        setData(json);
        json.forEach((item) => {
          if (!heightAnims[item.okul_id]) {
            heightAnims[item.okul_id] = new Animated.Value(0);
          }
        });
      })
      .catch(() => {
        setModalMessage({ title: 'Hata', message: 'Veriler alınamadı.' });
        setModalVisible(true);
      })
      .finally(() => setLoading(false));
  }, [user]);

  const toggleOkul = (okulId: number) => {
    const isOpen = openOkulIds[okulId];
    setOpenOkulIds((prev) => ({
      ...prev,
      [okulId]: !prev[okulId],
    }));
    Animated.timing(heightAnims[okulId], {
      toValue: isOpen ? 0 : 1,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  };

  const handleSelectSandik = async (sandikId: number) => {
    try {
      const res = await fetch(`http://192.168.1.172:3001/api/ilce-sandik/${sandikId}`);
      if (!res.ok) throw new Error('Sandık bulunamadı');
      const sandikData: Sandik = await res.json();
      setSelectedSandik(sandikData);
    } catch (error) {
      setModalMessage({ title: 'Hata', message: 'Sandık detayları alınamadı.' });
      setModalVisible(true);
    }
  };

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (selectedSandik) {
          setSelectedSandik(null);
          setQrSandikNo(null);
          setTutanakUri(null);
          setModalVisible(false);
          return true;
        }
        setModalMessage({ title: 'Çıkış', message: 'Çıkmak istediğinize emin misiniz?' });
        setModalVisible(true);
        return true;
      };

      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [selectedSandik])
  );

  if (loading) {
    return (
      <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <LinearGradient colors={['#4a0e1a', '#6b1e2c', '#8b2f3e']} style={styles.container}>
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#ffffff" />
            <Text style={styles.loadingText}>Yükleniyor...</Text>
          </View>
        </LinearGradient>
      </Animated.View>
    );
  }

  if (!user) {
    return (
      <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
        <LinearGradient colors={['#4a0e1a', '#6b1e2c', '#8b2f3e']} style={styles.container}>
          <View style={styles.centered}>
            <Text style={styles.loadingText}>Lütfen giriş yapınız.</Text>
          </View>
        </LinearGradient>
      </Animated.View>
    );
  }

  const okulMap: { [key: number]: OkulSandik[] } = {};
  data.forEach((item) => {
    if (!okulMap[item.okul_id]) {
      okulMap[item.okul_id] = [];
    }
    if (!okulMap[item.okul_id].some(s => s.sandik_id === item.sandik_id)) {
      okulMap[item.okul_id].push(item);
    }
  });

  const ilceAdi = data[0]?.ilce_adi || 'Bilinmiyor';

  if (selectedSandik) {
    const currentTutanakUri = tutanakMap[selectedSandik.sandik_id] || null;
    return (
      <OkulSorumlusuSandikDetay
        sandik={selectedSandik}
        onBack={() => {
          setSelectedSandik(null);
          setQrSandikNo(null);
          setTutanakUri(null);
        }}
        qrSandikNo={qrSandikNo}
        tutanakUri={currentTutanakUri}
      />
    );
  }

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }]}>
      <LinearGradient colors={['#4a0e1a', '#6b1e2c', '#8b2f3e']} style={styles.container}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.content}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.card}>
              <Text style={styles.title}>Hoş geldiniz, {user.name} {user.surname}</Text>
              <Text style={styles.role}>Görev: İlçe Sorumlusu</Text>
              <Text style={styles.nameSurname}>İlçeniz: {ilceAdi}</Text>
              <Text style={styles.info}>Sorumlu olduğunuz okullar ve sandıklar:</Text>
              <TouchableOpacity
                style={styles.button}
                onPress={handleImagePickAndScan}
                activeOpacity={0.7}
              >
                <LinearGradient colors={['#5e2a4a', '#8b3f6b']} style={styles.buttonGradient}>
                  <Text style={styles.buttonText}>QR ile Sandık Sorgula</Text>
                </LinearGradient>
              </TouchableOpacity>
              {Object.entries(okulMap).length === 0 && (
                <Text style={styles.itemValue}>Okul veya sandık bulunamadı.</Text>
              )}
              {Object.entries(okulMap).map(([okulId, sandiklar]) => {
                const height = heightAnims[Number(okulId)].interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, sandiklar.length * 60],
                });
                return (
                  <View key={okulId} style={styles.okulContainer}>
                    <TouchableOpacity onPress={() => toggleOkul(Number(okulId))} activeOpacity={0.7}>
                      <LinearGradient colors={['#9c2f4b', '#c93f61']} style={styles.okulTitleGradient}>
                        <Text style={styles.okulTitle}>{sandiklar[0]?.okul_adi || 'Bilinmeyen Okul'}</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                    <Animated.View style={[styles.sandikList, { height, overflow: 'hidden' }]}>
                      {sandiklar
                        .sort((a, b) => a.sandik_no - b.sandik_no)
                        .map((sandik) => (
                          <TouchableOpacity
                            key={sandik.sandik_id}
                            style={styles.button}
                            onPress={() => handleSelectSandik(sandik.sandik_id)}
                            activeOpacity={0.7}
                          >
                            <LinearGradient colors={['#8b3f2f', '#c95f3f']} style={styles.sandikButtonGradient}>
                              <Text style={styles.buttonText}>{sandik.sandik_no}</Text>
                            </LinearGradient>
                          </TouchableOpacity>
                        ))}
                    </Animated.View>
                  </View>
                );
              })}
            </View>
          </ScrollView>

          <Modal visible={modalVisible} transparent animationType="fade" onRequestClose={() => setModalVisible(false)}>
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
                          setModalVisible(false);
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
        </KeyboardAvoidingView>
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
    marginBottom: 4,
    textAlign: 'center',
    fontWeight: '500',
  },
  nameSurname: {
    fontSize: 16,
    color: '#6b1e2c',
    marginBottom: 16,
    textAlign: 'center',
    fontWeight: '500',
  },
  info: {
    fontSize: 16,
    color: '#4a0e1a',
    fontWeight: '600',
    marginBottom: 12,
  },
  okulContainer: {
    marginBottom: 16,
  },
  okulTitleGradient: {
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  okulTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    textAlign: 'center',
  },
  sandikList: {
    marginTop: 8,
    paddingLeft: 16,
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
  sandikButtonGradient: {
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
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
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  partyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  partyLogo: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    padding: 4,
  },
  logoPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(156, 47, 75, 0.2)',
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
});