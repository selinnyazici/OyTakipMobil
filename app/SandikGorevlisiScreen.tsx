import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { Camera } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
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
  View
} from 'react-native';
import { useUser } from '../context/UserContext';

interface Sandik {
  sandik_id: number;
  sandik_no: string;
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
}

interface SandikDetailsProps {
  sandik: Sandik;
  onBack: () => void;
  qrSandikNo: string | null;
  tutanakUri: string | null;
  setShowImageFullScreen: (value: boolean) => void;
}

function SandikDetails({
  sandik,
  onBack,
  qrSandikNo,
  tutanakUri,
  setShowImageFullScreen,
}: SandikDetailsProps) {
  const [sandikData, setSandikData] = React.useState<Sandik>(sandik);
  const [aVote, setAVote] = React.useState('');
  const [bVote, setBVote] = React.useState('');
  const [cVote, setCVote] = React.useState('');
  const [digerVote, setDigerVote] = React.useState('');
  const [modalVisible, setModalVisible] = React.useState(false);
  const [modalMessage, setModalMessage] = React.useState({ title: '', message: '' });
  const [showImageFullScreen, setShowImageFullScreenLocal] = React.useState(false);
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
    const vote = parseInt(value);
    if (isNaN(vote)) {
      setModalVisible(true);
      setModalMessage({ title: 'Hata', message: 'Lütfen geçerli bir sayı girin.' });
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
      const res = await fetch('http://192.168.1.172:3001/api/updateVote', {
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

  useEffect(() => {
    const backAction = () => {
      onBack();
      return true;
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, [onBack]);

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
                    <Text style={styles.qrResult}>QR'dan Okunan Sandık ID: {qrSandikNo}</Text>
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
                  onSubmitEditing={() => updateVote('a', aVote)}
                />
                <TouchableOpacity
                  style={styles.button}
                  onPress={() => updateVote('a', aVote)}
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
                  onSubmitEditing={() => updateVote('b', bVote)}
                />
                <TouchableOpacity
                  style={styles.button}
                  onPress={() => updateVote('b', bVote)}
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
                  onSubmitEditing={() => updateVote('c', cVote)}
                />
                <TouchableOpacity
                  style={styles.button}
                  onPress={() => updateVote('c', cVote)}
                  activeOpacity={0.7}
                >
                  <LinearGradient colors={['#9c2f4b', '#c93f61']} style={styles.buttonGradient}>
                    <Text style={styles.buttonText}>{sandikData.c_partisi_adi} Oyunu Güncelle</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Diğer Oy Güncelle</Text>
                <TextInput
                  placeholder="Sayı girin"
                  placeholderTextColor="#b0a1a8"
                  keyboardType="numeric"
                  value={digerVote}
                  onChangeText={setDigerVote}
                  style={styles.input}
                  returnKeyType="done"
                  onSubmitEditing={() => updateVote('diger', digerVote)}
                />
                <TouchableOpacity
                  style={styles.button}
                  onPress={() => updateVote('diger', digerVote)}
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

export default function SandikGorevlisiScreen() {
  const { user } = useUser();
  const navigation = useNavigation();
  const [sandiklar, setSandiklar] = useState<Sandik[]>([]);
  const [selectedSandik, setSelectedSandik] = useState<Sandik | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMessage, setModalMessage] = useState({ title: '', message: '' });
  const [qrSandikNo, setQrSandikNo] = useState<string | null>(null);
  const [tutanakUri, setTutanakUri] = useState<string | null>(null);
  const [showImageFullScreen, setShowImageFullScreen] = useState(false);
  const [tutanakMap, setTutanakMap] = useState<Record<number, string>>({});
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

  useEffect(() => {
    if (!user?.id) return;

    const fetchSandiklar = async () => {
      setLoading(true);
      try {
        const res = await fetch(`http://192.168.1.172:3001/api/sandik-gorevlisi/${user.id}`);
        const data = await res.json();
        const sortedData = [...data].sort((a: Sandik, b: Sandik) => parseInt(a.sandik_no) - parseInt(b.sandik_no));
        setSandiklar(sortedData);
      } catch (err) {
        console.error('Sandıklar alınamadı:', err);
        setModalVisible(true);
        setModalMessage({ title: 'Hata', message: 'Sandıklar alınamadı.' });
      } finally {
        setLoading(false);
      }
    };
    fetchSandiklar();
  }, [user]);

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

  const handleImagePickAndScan = async () => {
    const permissionResult = await Camera.requestCameraPermissionsAsync();
    if (!permissionResult.granted) {
      console.log("Kamera izni reddedildi");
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
          const found = sandiklar.find(s => String(s.sandik_id) === String(scannedData));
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
        console.error("QR analiz hatası:", err);
        setModalVisible(true);
        setModalMessage({ title: 'Hata', message: 'QR kod analizi başarısız.' });
      }
    }
  };

  useEffect(() => {
    const backAction = () => {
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

    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => backHandler.remove();
  }, [selectedSandik]);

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
      <SandikDetails
        sandik={selectedSandik}
        onBack={() => {
          setSelectedSandik(null);
          setQrSandikNo(null);
          setTutanakUri(null);
          setShowImageFullScreen(false);
        }}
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
              <Text style={styles.role}>Görev: Sandık Görevlisi</Text>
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
              {sandiklar.map((sandik) => (
                <TouchableOpacity
                  key={sandik.sandik_id}
                  style={styles.button}
                  onPress={() => handleSelectSandik(sandik.sandik_id)}
                  activeOpacity={0.7}
                >
                  <LinearGradient colors={['#9c2f4b', '#c93f61']} style={styles.buttonGradient}>
                    <Text style={styles.buttonText}>{sandik.sandik_no}</Text>
                  </LinearGradient>
                </TouchableOpacity>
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
                      onPress={() =>
                        navigation.reset({ index: 0, routes: [{ name: 'LoginScreen' as never }] })
                      }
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
  logoPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  partyLogo: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    padding: 4,
  },
});