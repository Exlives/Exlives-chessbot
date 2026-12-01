# Exlives chessbot

Satranç tahtasını ve Rekor Oyun'daki Okey ıstakasını okuyup Chrome/Edge üzerinde öneri gösteren bir tarayıcı uzantısı.

- **Satranç:** Chess.com, Lichess ve World Chess. Tahtayı okur, Stockfish 19 ile en iyi hamleyi bulur, isteğe bağlı olarak hamleyi oynar.
- **Okey (101):** Rekor Oyun'daki Okey sayfasında alttaki ıstakayı okur ve atman için bir taş önerir.

> **Önemli:** Uzantı yardımcı bir araçtır. Resmi turnuvalarda veya dereceli oyunlarda kullanmadan önce ilgili platformun kurallarını kontrol et.

---

## İçindekiler

- [Kurulum](#kurulum)
- [Hızlı başlangıç](#hızlı-başlangıç)
- [Pencere modları](#pencere-modları)
- [Satranç özellikleri](#satranç-özellikleri)
- [Analiz seviyeleri](#analiz-seviyeleri)
- [Okey özellikleri](#okey-özellikleri)
- [İzinler](#izinler)
- [Sorun giderme](#sorun-giderme)
- [Bilinen sınırlamalar](#bilinen-sınırlamalar)

---

## Kurulum

Uzantı Chrome Web Mağazası'nda yayınlanmadığı için **paketlenmemiş** olarak yüklenir.

### Chrome

1. Adres çubuğuna `chrome://extensions` yaz ve Enter'a bas.
2. Sağ üstteki **Geliştirici modu** anahtarını aç.
3. Sol üstteki **Paketlenmemiş öğe yükle** düğmesine tıkla.
4. Uzantı dosyalarının bulunduğu klasörü seç. Bu klasörün içinde `manifest.json` dosyası olmalı.
5. Kartta **Exlives chessbot** göründüğünden emin ol.

### Edge

1. `edge://extensions` sayfasını aç.
2. Sol alttaki **Geliştirici modu** anahtarını aç.
3. **Paketlenmemiş uzantıyı yükle** düğmesine tıkla ve klasörü seç.

### Güncelleme

Dosyalarda değişiklik yaptıktan sonra:

1. `chrome://extensions` sayfasında uzantı kartındaki **Yenile** simgesine bas.
2. Açık uzantı penceresini kapat ve uzantı simgesine tekrar tıklayarak aç.
3. Satranç veya Okey sekmesini F5 ile yenile.

> Yenilemeden sonra eski pencere hâlâ açıksa eski dosyalarla çalışmaya devam eder. Pencereyi mutlaka kapatıp yeniden aç.

---

## Hızlı başlangıç

### Satranç

1. Chess.com, Lichess veya World Chess'te bir oyun aç.
2. Oyun sekmesindeyken Chrome araç çubuğundaki **Exlives chessbot** simgesine tıkla.
3. Pencerede **Senin taşlarının rengi** seçeneğini belirle. Kendi taşların beyazsa "Beyaz taşlarım", siyahsa "Siyah taşlarım" seç.
4. **Şimdi analiz et** düğmesine bas ya da **Ekran izleme** açıksa tahta değiştikçe otomatik analiz başlar.
5. Sonuç kartında hamle, açıklama ve kazanma olasılığı görünür.

### Okey

1. Rekor Oyun'da Okey oyununu aç.
2. Okey sekmesindeyken uzantı simgesine tıkla. Okey yardımcısı açılır.
3. Oyun başladıktan sonra **Istakayı oku ve analiz et** düğmesine bas.
4. Okunan taşlar ve atman önerilen taş görünür. Taşı oyunda kendin atarsın.

---

## Pencere modları

Uzantı penceresi üç farklı boyutta kullanılabilir. Her mod için pencere konumu ayrı ayrı kaydedilir.

| Mod | Ne zaman kullanılır | İçerik |
|---|---|---|
| **Tam görünüm** | Ayarları değiştirmek ve ayrıntıları görmek için | Renk ve derinlik seçicileri, açma/kapama düğmeleri, sonuç kartı, tahta önizlemesi |
| **Mini mod** | Tahtanın yanında yer kaplamadan bakmak için | Sonuç kartı, kazanma olasılığı, otomatik oyun, yeni oyun |
| **Mikro çubuk** | En küçük alan için | Başlık satırında kazanma rozeti ve iki düğme |

Mod geçişleri başlıktaki düğmelerle yapılır:

- **Mini mod** düğmesi: Tam görünümden mini moda geçer.
- **↙** düğmesi: Mini moddan mikro çubuğa geçer.
- **↗** düğmesi: Geri döner.

### Sabitle düğmesi

Başlık satırındaki iğne simgesi pencerenin Chrome'da arkaya düşüp düşmeyeceğini belirler:

- **Açık (varsayılan):** Pencere öne alınır. Chrome'da başka bir yere tıkladığında geri öne gelir.
- **Kapalı:** Pencere normal bir pencere gibi davranır. Arkaya düşebilir ve adres çubuğuna serbestçe tıklayabilirsin.

Seçim tarayıcıda saklanır, pencereyi kapatıp açsan da korunur.

---

## Satranç özellikleri

### Tahta okuma

Uzantı açık sekmedeki satranç tahtasını okur ve konumu kendisi kurar. Hamle listesi okunabiliyorsa tam hamle geçmişi yeniden oynatılır; böylece rok, geçerken alma ve tekrar durumları doğru hesaplanır.

### Ekran izleme

- **Açıkken:** Tahtada değişiklik olduğunda konumu otomatik takip eder ve yeni analiz başlatır.
- **Kapalıyken:** Yalnızca **Şimdi analiz et** düğmesine bastığında tahtayı okur.

### Otomatik oyun

Açıkken, kendi sıran geldiğinde bulunan hamleyi tahtada oynatır. Hamle oynatılmadan önce bir bekleme süresi uygulanabilir.

- Rakibin sırasında öneri vermez.
- Sıra doğrulanamazsa güvenlik için hamle yapmadan bekler.
- Oyun sonucu algılanırsa motor durur.
- Kapatılırsa hamleyi kendin oynarsın.

### Tahtada ok göster

**Tahtada oku göster** düğmesi önerilen hamleyi oyun tahtasının üzerinde ok olarak gösterir.

### Kazanma olasılığı

Motorun skorundan, hamleyi yapacak tarafın kazanma yüzdesi hesaplanır. Yüzde sabit bir kutuda gösterilir ve analiz sırasında kaybolmaz. Mat tehdidi varsa yüzde %100 veya %0 olur. Bu bir tahmindir, kesin sonuç değildir.

### Hamle açıklaması

Önerinin altında motor puanı, kısa varyant ve hamlenin etkisi (şah, taş alma, terfi) yazılır.

### Tekrar beraberliği önleme

Üç tekrar beraberliğine götürecek hamleler adaylardan çıkarılır. Tekrarsız yasal hamle kalmazsa tekrara izin verilir.

---

## Analiz seviyeleri

Derinlik seçici her analizin süresini belirler:

| Seviye | Motor | Yaklaşık süre | Not |
|---|---|---|---|
| **Hızlı** | Lite | 50 ms | En az kaynak kullanır |
| **Dengeli** | Tam | yaklaşık 1,2 saniye | Varsayılan |
| **Derin** | Tam | yaklaşık 6 saniye | En güçlü öneri |

- Kendi sıranda saat 20 saniyenin altına inerse uzantı hızlı moda geçer.
- Tam motor cihazın işlemci sayısına göre en fazla 8 iş parçacığı ve 512 MB hash belleği kullanır.
- Motor ilk yüklendiğinde biraz zaman alabilir.
- Motor yanıt vermezse en fazla iki kez yeniden başlatılır.

---

## Okey özellikleri

Okey yardımcısı Rekor Oyun'un Okey sayfasında çalışır.

- **Istaka okuma:** Yalnızca alttaki kendi ıstakanı okur. Rakiplerin kapalı taşlarına bakmaz.
- **Atma önerisi:** Seri ve set bağlantılarına göre hangi taşın atılacağını önerir. Elden çıkarılması en uygun taşı gerekçesiyle gösterir.
- **Sahte okey:** Sahte okey (R) ayrı işaretlenir.

Taşı oyunda kendin atarsın. Uzantı oyuna otomatik hamle göndermez.

> Bu ilk sürüm 101 Okey için temel seri ve set bağlantılarını kullanır. 101 açma puanını ve masaya işlemeyi henüz değerlendirmez.

---

## İzinler

Uzantı yalnızca gerekli izinleri ister:

| İzin | Neden |
|---|---|
| `activeTab` | Uzantı simgesine tıklandığında aktif sekmeyi okumak |
| `scripting` | Satranç ve Okey sayfasına okuyucu yüklemek, hamleleri sayfada uygulamak |
| `windows` | Uzantı penceresini açmak, konumunu ve modunu yönetmek |
| `system.display` | Pencerenin ekran dışına taşmadan açılmasını sağlamak |
| `tabs` | Oyun sekmesini bulmak ve bağlantıyı kurmak |
| `storage` | Pencere konumunu, modunu ve tercihleri kaydetmek |

Uzantı yalnızca şu sitelerde içerik betiği çalıştırır: `chess.com`, `lichess.org`, `worldchess.com` ve `rekoroyun.com` (Okey sayfası). Oyun dışındaki sayfalara erişmez.

Hamle gönderimi `chrome.debugger` yerine sayfa içi olaylarla yapılır. Bu yüzden Chrome'un "hata ayıklama" uyarısı çıkmaz.

---

## Sorun giderme

**Pencere açılmıyor veya "desteklenen bir satranç sitesi değil" yazıyor**
Satranç sekmesine geçip uzantı simgesine tekrar tıkla. Adres `chess.com`, `lichess.org` veya `worldchess.com` ile başlamalı.

**Okey ıstakası okunamıyor**
Oyun başladıktan sonra, taşlar ekranda görünürken tekrar dene. Sayfa yenilendiyse Okey sekmesini F5 ile yenile.

**Analiz hatası: "Stockfish worker hatası"**
Uzantıyı `chrome://extensions` sayfasından yenile, pencereyi kapatıp yeniden aç. Hata sürerse tarayıcı konsolunu (sağ tık → İncele → Konsol) açıp kırmızı hata satırlarını not al.

**Değişiklik görünmüyor**
Uzantıyı yenilediğinden, pencereyi kapatıp yeniden açtığından ve sayfayı yenilediğinden emin ol.

**Oto oyun hamleyi oynatmıyor**
Sitenin tahta etkileşimini engellediği olabilir. Hamleyi kendin oyna. Oto oyunu kapatmak da bu durumda işe yarar.

---

## Bilinen sınırlamalar

- **Hamle oynatma garanti değildir.** Sanal fare olayları bazı sitelerde kabul edilmeyebilir.
- **Motor dosyası büyüktür.** Tam Stockfish dosyası yaklaşık 95 MB olduğu için uzantının boyutunu artırır.
- **Özel konumlar.** Geçerken alma (en passant) ve daha önce kaybedilmiş rok hakları görüntüden güvenilir biçimde anlaşılamadığı için bu durumlarda öneri yanlış olabilir. Standart başlangıç konumunda rok ve kale hakları doğru kabul edilir.
- **Okey kapsamı.** Yalnızca alttaki ıstaka okunur ve 101 Okey için temel bağlantılar değerlendirilir.
- **Kullanım koşulları.** Uzantı canlı platformlarda kullanım kurallarına ve sitenin çalışma koşullarına tabidir.

---

## Lisanslar

- Stockfish lisansı ve kaynak bilgisi `vendor/stockfish/` klasöründedir.
- chess.js lisansı `vendor/CHESSJS-LICENSE.txt` dosyasındadır.
