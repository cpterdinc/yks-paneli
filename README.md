# YKS Takip

`index.html` dosyasını tarayıcıda açarak paneli kullanabilirsin. İnternet bağlantısı veya paket kurulumu gerekmez.

## GitHub Pages

1. GitHub’da bir depo oluştur ve bu klasörün içeriğini deponun köküne yükle.
2. Depoda **Settings → Pages** bölümünü aç.
3. **Deploy from a branch** seçeneğiyle `main` dalını ve `/ (root)` klasörünü seçip kaydet.
4. Yayın tamamlandığında Pages ekranındaki bağlantıyı aç.

`veri.js` deneme sonuçları ve tercih listesini içerir. Siteyi herkese açık yayınlarsan ziyaretçiler bu verilere erişebilir. Girilen kişisel hedefler ve Y-SAY sırası tarayıcıda saklanır.

## Veriyi güncelleme

Excel dosyalarını site klasörünün üst dizininde tut. Windows’ta PowerShell 7 ile site klasöründen çalıştır:

```powershell
pwsh -File ./aktar.ps1
```

Excel dosyaları başka bir klasördeyse `-Kaynak` parametresiyle yolunu ver. Çalışma kitaplarındaki yeni formül sonuçlarının aktarılması için önce Excel’de hesaplayıp kaydet. Ardından üretilen `veri.js` dosyasını depoya yükle.

## Hesaplama

- TYT ve AYT görünümleri, çalışma kitabında cevap sayısı ve toplam neti olan standart oturumları kullanır. Ayrı GİS sütunlarındaki kısmi sınavlar grafiklere alınmaz.
- Birleşik görünüm, veride aynı satırda kayıtlı TYT ve AYT netlerini toplar. Toplam net, Y-SAY puanı veya başarı sırası hesabı değildir.
- Denemeler dosyadaki tarihe göre sıralanır. Tarih, kurum, yayın, tür, deneme numarası ve netleri aynı olan tekrarlar birleştirilir.
- Bilkent Bilgisayar Mühendisliği adı ve 44 AYT neti, deneme dosyasındaki hedef alanından gelir. Program hedef kartı taban değerlerini tercih listesinden, aday netlerini kaynak ve yıl bilgisiyle birlikte hedefler.js dosyasından alır. Net farkları son 5 geçerli TYT ve AYT oturumunun ayrı ortalamalarıyla hesaplanır. Fen ve Sosyal Bilimler için adayın toplamı tam net olduğunda branş karşılığı gösterilir. Diğer durumlarda aday karşılaştırması toplam üzerinden yapılır.
- Tercih tablosu, kullanıcının girdiği Y-SAY sırasıyla Excel’deki taban sıraların farkını gösterir. Deneme sıraları kendi katılımcı gruplarına aittir. Tercih tablosu, çalışma kitabında yılı belirtilen değerlerin yılını gösterir.


