// @ts-nocheck
import React, { useState, useEffect } from 'react';
import {
    StyleSheet, Text, View, TextInput, TouchableOpacity,
    FlatList, Image, Alert, Modal, SafeAreaView, Platform, Keyboard
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';

// 📡 API AYARLARI
const API_URL = Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';

export default function SocialApp() {
    const [token, setToken] = useState<string | null>(null);
    const [user, setUser] = useState<any>(null);
    const [activeTab, setActiveTab] = useState('feed');

    // Auth Form
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoginView, setIsLoginView] = useState(true);
    const [fullName, setFullName] = useState('');
    const [username, setUsername] = useState('');

    // Feed & Post
    const [feed, setFeed] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [postContent, setPostContent] = useState('');
    const [selectedImage, setSelectedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);

    // 🔥 YENİ: ARAMA STATELERİ
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<any[]>([]);

    // Search
    const [followId, setFollowId] = useState('');

    useEffect(() => {
        checkLogin();
    }, []);

    const checkLogin = async () => {
        try {
            const savedToken = await AsyncStorage.getItem('token');
            if (savedToken) {
                setToken(savedToken);
                fetchFeed(savedToken);
                fetchProfile(savedToken);
            }
        } catch (e) { console.log(e); }
    };

    // --- API İŞLEMLERİ ---

    const handleAuth = async () => {
        const endpoint = isLoginView ? '/login' : '/register';
        const payload = isLoginView
            ? { email, password }
            : { email, password, username, full_name: fullName };

        try {
            const res = await axios.post(`${API_URL}${endpoint}`, payload);

            if (res.data.token) {
                await AsyncStorage.setItem('token', res.data.token);
                setToken(res.data.token);
                setUser(res.data.user);
                fetchFeed(res.data.token);
            } else if (!isLoginView) {
                Alert.alert("Başarılı", "Şimdi giriş yapabilirsiniz.");
                setIsLoginView(true);
            }
        } catch (error: any) {
            Alert.alert("Hata", error.response?.data?.error || "Bir sorun oluştu");
        }
    };

    const handleLogout = async () => {
        await AsyncStorage.removeItem('token');
        setToken(null);
        setUser(null);
        setFeed([]);
        setActiveTab('feed');
    };

    const fetchProfile = async (currentToken: string) => {
        try {
            const res = await axios.get(`${API_URL}/me`, {
                headers: { Authorization: `Bearer ${currentToken}` }
            });
            setUser(res.data.user);
        } catch (e) { console.log("Profil çekilemedi"); }
    };

    const fetchFeed = async (currentToken: string | null) => {
        setLoading(true);
        try {
            const res = await axios.get(`${API_URL}/feed`, {
                headers: { Authorization: `Bearer ${currentToken || token}` }
            });
            setFeed(res.data.feed);
        } catch (e) { console.log("Feed çekilemedi"); }
        setLoading(false);
    };

    // 🔥 YENİ: KULLANICI ARAMA
    const handleSearch = async () => {
        if (!searchQuery.trim()) return;
        try {
            const res = await axios.get(`${API_URL}/users/search?q=${searchQuery}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setSearchResults(res.data.users);
            Keyboard.dismiss();
        } catch (e) { Alert.alert("Hata", "Arama yapılamadı."); }
    };

    // 🔥 GÜNCELLENDİ: TAKİP ET (ID ile)
    const handleFollow = async (targetId: number) => {
        try {
            await axios.post(`${API_URL}/follow`, { followingId: targetId }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            Alert.alert("Başarılı", "Kullanıcı takip edildi! 🎉");
            if (token) fetchFeed(token);
        } catch (e) {
            Alert.alert("Hata", "Takip edilemedi (Kendin olabilirsin veya ID geçersiz).");
        }
    };

    const handleDeletePost = (postId: number) => {
        Alert.alert("Sil", "Emin misin?", [
            { text: "İptal", style: "cancel" },
            {
                text: "Sil", style: "destructive", onPress: async () => {
                    try {
                        await axios.delete(`${API_URL}/posts/${postId}`, {
                            headers: { Authorization: `Bearer ${token}` }
                        });
                        if (token) fetchFeed(token);
                    } catch (e) { Alert.alert("Hata", "Silinemedi"); }
                }
            }
        ]);
    };

    const pickImage = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 1,
        });

        if (!result.canceled) {
            setSelectedImage(result.assets[0]);
        }
    };

    const handlePost = async () => {
        if (!postContent && !selectedImage) {
            return Alert.alert("Hata", "İçerik giriniz.");
        }

        let imageUrl = null;
        try {
            if (selectedImage) {
                const formData = new FormData();
                // @ts-ignore: React Native FormData
                formData.append('image', {
                    uri: selectedImage.uri,
                    type: 'image/jpeg',
                    name: 'upload.jpg',
                });

                const uploadRes = await axios.post(`${API_URL}/upload`, formData, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'multipart/form-data',
                    },
                });
                imageUrl = uploadRes.data.imageUrl;
            }

            await axios.post(`${API_URL}/posts`,
                { content: postContent, image_url: imageUrl },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            setModalVisible(false);
            setSelectedImage(null);
            setPostContent('');
            if (token) fetchFeed(token);

        } catch (e) { Alert.alert("Hata", "Post atılamadı"); }
    };

    const fixImageUrl = (url: string) => {
        if (!url) return null;
        return Platform.OS === 'android' ? url.replace('localhost', '10.0.2.2') : url;
    };

    // --- EKRANLAR ---

    // 1. GİRİŞ EKRANI
    if (!token) {
        return (
            <SafeAreaView style={styles.centerContainer}>
                <View style={styles.authBox}>
                    <Text style={styles.title}>Social Connect 🌍</Text>
                    {!isLoginView && (
                        <>
                            <TextInput style={styles.input} placeholder="Kullanıcı Adı" value={username} onChangeText={setUsername} autoCapitalize="none" />
                            <TextInput style={styles.input} placeholder="Ad Soyad" value={fullName} onChangeText={setFullName} />
                        </>
                    )}
                    <TextInput style={styles.input} placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" />
                    <TextInput style={styles.input} placeholder="Şifre" value={password} onChangeText={setPassword} secureTextEntry />
                    <TouchableOpacity style={styles.btnPrimary} onPress={handleAuth}>
                        <Text style={styles.btnText}>{isLoginView ? "Giriş Yap" : "Kayıt Ol"}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setIsLoginView(!isLoginView)}>
                        <Text style={styles.linkText}>{isLoginView ? "Hesabın yok mu? Kayıt Ol" : "Giriş Yap"}</Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    // 2. ANA UYGULAMA (TABS)
    return (
        <SafeAreaView style={styles.container}>

            <View style={styles.content}>

                {/* TAB: FEED */}
                {activeTab === 'feed' && (
                    <>
                        <View style={styles.header}><Text style={styles.headerTitle}>Akış</Text></View>
                        <FlatList
                            data={feed}
                            keyExtractor={(item: any) => item.id.toString()}
                            refreshing={loading}
                            onRefresh={() => token && fetchFeed(token)}
                            renderItem={({ item }) => (
                                <View style={styles.card}>
                                    <View style={styles.cardHeader}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                            <View style={styles.avatarPlaceholder}><Text>👤</Text></View>
                                            <View>
                                                <Text style={styles.username}>{item.username}</Text>
                                                <Text style={styles.date}>{new Date(item.created_at).toLocaleDateString()}</Text>
                                            </View>
                                        </View>
                                        {user && item.username === user.username && (
                                            <TouchableOpacity onPress={() => handleDeletePost(item.id)}>
                                                <Text style={{ fontSize: 18 }}>🗑️</Text>
                                            </TouchableOpacity>
                                        )}
                                    </View>
                                    <Text style={styles.contentText}>{item.content}</Text>
                                    {item.image_url && (
                                        <Image source={{ uri: fixImageUrl(item.image_url) || undefined }} style={styles.postImage} resizeMode="cover" />
                                    )}
                                </View>
                            )}
                            ListEmptyComponent={<Text style={styles.emptyText}>Henüz post yok.</Text>}
                        />
                        <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
                            <Text style={{ fontSize: 30 }}>➕</Text>
                        </TouchableOpacity>
                    </>
                )}

                {/* TAB: SEARCH (YENİLENDİ) */}
                {activeTab === 'search' && (
                    <View style={styles.tabContainer}>
                        <Text style={[styles.headerTitle, { marginBottom: 20, textAlign: 'center' }]}>Kullanıcı Keşfet 🔍</Text>

                        {/* Arama Kutusu */}
                        <View style={{ flexDirection: 'row', marginBottom: 20 }}>
                            <TextInput
                                style={[styles.input, { flex: 1, marginBottom: 0, marginRight: 10 }]}
                                placeholder="Kullanıcı adı ara..."
                                value={searchQuery}
                                onChangeText={setSearchQuery}
                                autoCapitalize="none"
                            />
                            <TouchableOpacity style={[styles.btnPrimary, { marginTop: 0, width: 80 }]} onPress={handleSearch}>
                                <Text style={styles.btnText}>Ara</Text>
                            </TouchableOpacity>
                        </View>

                        {/* Sonuç Listesi */}
                        <FlatList
                            data={searchResults}
                            keyExtractor={(item: any) => item.id.toString()}
                            renderItem={({ item }) => (
                                <View style={styles.searchResultItem}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                        <View style={styles.avatarPlaceholderSmall}><Text>👤</Text></View>
                                        <View>
                                            <Text style={styles.resultName}>{item.full_name}</Text>
                                            <Text style={styles.resultUsername}>@{item.username}</Text>
                                        </View>
                                    </View>
                                    {/* Kendi kendimizi takip etmemek için buton gizleme */}
                                    {user && user.id !== item.id && (
                                        <TouchableOpacity style={styles.btnSmall} onPress={() => handleFollow(item.id)}>
                                            <Text style={styles.btnSmallText}>Takip Et</Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            )}
                            ListEmptyComponent={<Text style={styles.emptyText}>{searchResults.length === 0 && searchQuery ? "Kullanıcı bulunamadı." : "Arama yapmak için yazmaya başla."}</Text>}
                        />
                    </View>
                )}

                {/* TAB: PROFILE */}
                {activeTab === 'profile' && (
                    <View style={styles.centerView}>
                        <View style={styles.profileAvatarBig}><Text style={{ fontSize: 50 }}>👤</Text></View>
                        <Text style={styles.profileName}>{user?.full_name}</Text>
                        <Text style={styles.profileHandle}>@{user?.username}</Text>
                        <Text style={styles.profileEmail}>{user?.email}</Text>

                        <View style={styles.statsRow}>
                            <View style={styles.stat}><Text style={styles.statNum}>ID: {user?.id}</Text></View>
                        </View>

                        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                            <Text style={styles.logoutText}>Çıkış Yap</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>

            {/* BOTTOM BAR */}
            <View style={styles.bottomBar}>
                <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('feed')}>
                    <Text style={{ fontSize: 24 }}>🏠</Text>
                    <Text style={[styles.tabText, activeTab === 'feed' && styles.activeTab]}>Akış</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('search')}>
                    <Text style={{ fontSize: 24 }}>🔍</Text>
                    <Text style={[styles.tabText, activeTab === 'search' && styles.activeTab]}>Keşfet</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('profile')}>
                    <Text style={{ fontSize: 24 }}>👤</Text>
                    <Text style={[styles.tabText, activeTab === 'profile' && styles.activeTab]}>Profil</Text>
                </TouchableOpacity>
            </View>

            {/* POST MODAL */}
            <Modal visible={modalVisible} animationType="slide">
                <SafeAreaView style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <Text style={styles.headerTitle}>Yeni Gönderi</Text>
                        <TouchableOpacity onPress={() => setModalVisible(false)}><Text style={{ fontSize: 20 }}>❌</Text></TouchableOpacity>
                    </View>
                    <View style={{ padding: 20 }}>
                        <TextInput style={styles.textArea} placeholder="Neler düşünüyorsun?" multiline value={postContent} onChangeText={setPostContent} />
                        <TouchableOpacity style={styles.imageBtn} onPress={pickImage}><Text>📸 {selectedImage ? "Resim Seçildi" : "Resim Ekle"}</Text></TouchableOpacity>
                        {selectedImage && <Image source={{ uri: selectedImage.uri }} style={{ width: 100, height: 100, marginBottom: 10 }} />}
                        <TouchableOpacity style={styles.btnPrimary} onPress={handlePost}><Text style={styles.btnText}>Paylaş</Text></TouchableOpacity>
                    </View>
                </SafeAreaView>
            </Modal>

        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F2F2F7', paddingTop: Platform.OS === "android" ? 30 : 0 },
    centerContainer: { flex: 1, justifyContent: 'center', backgroundColor: '#F2F2F7' },
    content: { flex: 1 },
    tabContainer: { flex: 1, padding: 20 },

    authBox: { margin: 20, padding: 20, backgroundColor: 'white', borderRadius: 20, elevation: 5 },
    title: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginBottom: 20, color: '#007AFF' },
    input: { backgroundColor: '#F9F9F9', padding: 15, borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: '#DDD' },
    btnPrimary: { backgroundColor: '#007AFF', padding: 15, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
    btnText: { color: 'white', fontWeight: 'bold' },
    linkText: { marginTop: 15, textAlign: 'center', color: '#007AFF' },

    header: { padding: 15, backgroundColor: 'white', borderBottomWidth: 1, borderColor: '#EEE', alignItems: 'center' },
    headerTitle: { fontSize: 20, fontWeight: 'bold' },

    card: { backgroundColor: 'white', marginHorizontal: 10, marginVertical: 6, borderRadius: 12, padding: 15, elevation: 2 },
    cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, justifyContent: 'space-between' },
    avatarPlaceholder: { width: 40, height: 40, backgroundColor: '#EEE', borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
    username: { fontWeight: 'bold', fontSize: 16 },
    date: { color: '#888', fontSize: 12 },
    contentText: { fontSize: 15, marginBottom: 10, lineHeight: 22 },
    postImage: { width: '100%', height: 250, borderRadius: 10 },
    emptyText: { textAlign: 'center', marginTop: 50, color: '#888' },

    fab: { position: 'absolute', bottom: 20, right: 20, width: 60, height: 60, backgroundColor: '#007AFF', borderRadius: 30, justifyContent: 'center', alignItems: 'center', elevation: 5 },

    centerView: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'white', padding: 20 },
    profileAvatarBig: { width: 100, height: 100, backgroundColor: '#EEE', borderRadius: 50, justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
    profileName: { fontSize: 22, fontWeight: 'bold' },
    profileHandle: { fontSize: 16, color: '#666', marginBottom: 5 },
    profileEmail: { fontSize: 14, color: '#888', marginBottom: 20 },
    statsRow: { flexDirection: 'row', marginBottom: 30 },
    stat: { backgroundColor: '#F2F2F7', padding: 10, borderRadius: 8 },
    statNum: { fontWeight: 'bold' },
    logoutBtn: { backgroundColor: '#FF3B30', paddingHorizontal: 30, paddingVertical: 12, borderRadius: 10 },
    logoutText: { color: 'white', fontWeight: 'bold' },

    bottomBar: { flexDirection: 'row', backgroundColor: 'white', borderTopWidth: 1, borderColor: '#EEE', paddingVertical: 10, justifyContent: 'space-around' },
    tabItem: { alignItems: 'center' },
    tabText: { fontSize: 12, color: '#999', marginTop: 2 },
    activeTab: { color: '#007AFF', fontWeight: 'bold' },

    modalContainer: { flex: 1, backgroundColor: 'white' },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderColor: '#EEE' },
    textArea: { height: 100, textAlignVertical: 'top', fontSize: 18 },
    imageBtn: { backgroundColor: '#EEE', padding: 15, borderRadius: 10, alignItems: 'center', marginVertical: 10 },

    // Search Results
    searchResultItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, backgroundColor: 'white', marginBottom: 10, borderRadius: 12, elevation: 1 },
    avatarPlaceholderSmall: { width: 35, height: 35, backgroundColor: '#EEE', borderRadius: 17.5, justifyContent: 'center', alignItems: 'center', marginRight: 10 },
    resultName: { fontWeight: 'bold', fontSize: 16 },
    resultUsername: { color: '#666', fontSize: 14 },
    btnSmall: { backgroundColor: '#007AFF', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 8 },
    btnSmallText: { color: 'white', fontWeight: 'bold', fontSize: 12 }
});