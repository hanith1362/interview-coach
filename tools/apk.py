# Android app: one screen that shows the reading app from inside the APK. No internet permission.
import os,shutil,subprocess,sys,tempfile,urllib.request
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';BIN=ROOT+'tools/bin/';TMP=tempfile.mkdtemp()+'/';os.makedirs(BIN,exist_ok=True)
for n,u in {'apktool_2.9.3.jar':'https://github.com/iBotPeaches/Apktool/releases/download/v2.9.3/apktool_2.9.3.jar','uber-apk-signer-1.3.0.jar':'https://github.com/patrickfav/uber-apk-signer/releases/download/v1.3.0/uber-apk-signer-1.3.0.jar','bundletool.jar':'https://github.com/google/bundletool/releases/download/1.18.1/bundletool-all-1.18.1.jar'}.items():
    if not os.path.exists(BIN+n): print('Downloading',n);urllib.request.urlretrieve(u,BIN+n)
from PIL import Image,ImageDraw
W=TMP+'app';shutil.rmtree(W,ignore_errors=True);PK='com/hanith/interviewcoach';VC,VN=sys.argv[1],sys.argv[2]
def w(f,s): os.makedirs(os.path.dirname(f'{W}/{f}'),exist_ok=True);open(f'{W}/{f}','w').write(s)
w('AndroidManifest.xml','''<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.hanith.interviewcoach">
<application android:label="@string/app_name" android:icon="@mipmap/ic_launcher" android:theme="@style/App" android:allowBackup="true" android:enableOnBackInvokedCallback="false" android:hardwareAccelerated="true" android:supportsRtl="true">
<activity android:name=".MainActivity" android:exported="true" android:launchMode="singleTask" android:configChanges="orientation|screenSize|smallestScreenSize|screenLayout|keyboard|keyboardHidden|navigation|density|fontScale|locale|layoutDirection" android:windowSoftInputMode="adjustResize">
<intent-filter><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent-filter></activity></application></manifest>''')
w('apktool.yml',f'''!!brut.androlib.apk.ApkInfo
version: 2.9.3
apkFileName: app.apk
isFrameworkApk: false
usesFramework:
  ids:
  - 1
sdkInfo:
  minSdkVersion: 26
  targetSdkVersion: 36
packageInfo:
  forcedPackageId: 127
versionInfo:
  versionCode: {VC}
  versionName: {VN}
doNotCompress:
- arsc
''')
w('res/values/strings.xml','<resources><string name="app_name">Interview Coach</string></resources>')
w('res/values/colors.xml','<resources><color name="band">#0b1f4b</color><color name="page">#ffffff</color></resources>')
w('res/values-night/colors.xml','<resources><color name="band">#0d1a40</color><color name="page">#070f26</color></resources>')
st=lambda p:f'<resources><style name="App" parent="{p}"><item name="android:statusBarColor">@color/band</item><item name="android:navigationBarColor">@color/band</item><item name="android:windowBackground">@color/page</item></style></resources>'
w('res/values/styles.xml',st('@android:style/Theme.Material.Light.NoActionBar'));w('res/values-night/styles.xml',st('@android:style/Theme.Material.NoActionBar'))
sp=lambda p:st(p).replace('</style>','<item name="android:windowSplashScreenBackground">#0b1f4b</item><item name="android:windowSplashScreenAnimatedIcon">@mipmap/ic_fg</item></style>')
w('res/values-v31/styles.xml',sp('@android:style/Theme.Material.Light.NoActionBar'));w('res/values-night-v31/styles.xml',sp('@android:style/Theme.Material.NoActionBar'))
w('res/mipmap-anydpi-v26/ic_launcher.xml','<?xml version="1.0" encoding="utf-8"?><adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/icon_bg"/><foreground android:drawable="@mipmap/ic_fg"/></adaptive-icon>')
w('res/values/icon.xml','<resources><color name="icon_bg">#0b1f4b</color></resources>')
def art(sz,pad,bg):
    k=4;Z=sz*k;im=Image.new('RGBA',(Z,Z),bg);d=ImageDraw.Draw(im);u=Z*(1-2*pad)/100;o=Z*pad
    box=lambda x,y,a,b,c,r:d.rounded_rectangle([o+x*u,o+y*u,o+(x+a)*u,o+(y+b)*u],r*u,fill=c)
    box(26,8,62,72,'#8ea6e6',9);box(12,20,62,72,'#ffffff',9);box(22,34,42,8,'#e0115f',4)
    for y,l in((50,42),(62,42),(74,26)): box(22,y,l,6,'#0b1f4b',3)
    return im.resize((sz,sz),Image.LANCZOS)
os.makedirs(W+'/res/mipmap-xxxhdpi');art(192,.12,'#0b1f4b').save(W+'/res/mipmap-xxxhdpi/ic_launcher.png');art(432,.28,(0,0,0,0)).save(W+'/res/mipmap-xxxhdpi/ic_fg.png')
os.makedirs(W+'/assets');shutil.copy(ROOT+'Data Interview Coach.html',W+'/assets/index.html')
w(f'smali/{PK}/MainActivity.smali',f'''.class public L{PK}/MainActivity;
.super Landroid/app/Activity;

.field private web:Landroid/webkit/WebView;

.field public pending:Ljava/lang/String;

.field public chooser:Landroid/webkit/ValueCallback;

.method public constructor <init>()V
    .locals 0
    invoke-direct {{p0}}, Landroid/app/Activity;-><init>()V
    return-void
.end method

.method protected onCreate(Landroid/os/Bundle;)V
    .locals 4
    invoke-super {{p0, p1}}, Landroid/app/Activity;->onCreate(Landroid/os/Bundle;)V
    new-instance v0, Landroid/webkit/WebView;
    invoke-direct {{v0, p0}}, Landroid/webkit/WebView;-><init>(Landroid/content/Context;)V
    iput-object v0, p0, L{PK}/MainActivity;->web:Landroid/webkit/WebView;
    invoke-virtual {{v0}}, Landroid/webkit/WebView;->getSettings()Landroid/webkit/WebSettings;
    move-result-object v1
    const/4 v2, 0x1
    invoke-virtual {{v1, v2}}, Landroid/webkit/WebSettings;->setJavaScriptEnabled(Z)V
    invoke-virtual {{v1, v2}}, Landroid/webkit/WebSettings;->setDomStorageEnabled(Z)V
    new-instance v3, L{PK}/Links;
    invoke-direct {{v3, p0}}, L{PK}/Links;-><init>(Landroid/app/Activity;)V
    invoke-virtual {{v0, v3}}, Landroid/webkit/WebView;->setWebViewClient(Landroid/webkit/WebViewClient;)V
    const/4 v3, 0x0
    invoke-virtual {{v0, v3}}, Landroid/webkit/WebView;->setBackgroundColor(I)V
    new-instance v3, L{PK}/Chrome;
    invoke-direct {{v3, p0}}, L{PK}/Chrome;-><init>(L{PK}/MainActivity;)V
    invoke-virtual {{v0, v3}}, Landroid/webkit/WebView;->setWebChromeClient(Landroid/webkit/WebChromeClient;)V
    new-instance v3, L{PK}/Files;
    invoke-direct {{v3, p0}}, L{PK}/Files;-><init>(L{PK}/MainActivity;)V
    const-string v1, "AndroidFiles"
    invoke-virtual {{v0, v3, v1}}, Landroid/webkit/WebView;->addJavascriptInterface(Ljava/lang/Object;Ljava/lang/String;)V
    new-instance v3, Landroid/widget/FrameLayout;
    invoke-direct {{v3, p0}}, Landroid/widget/FrameLayout;-><init>(Landroid/content/Context;)V
    invoke-virtual {{v3, v2}}, Landroid/view/View;->setFitsSystemWindows(Z)V
    const v1, -0xf4e0b5
    invoke-virtual {{v3, v1}}, Landroid/view/View;->setBackgroundColor(I)V
    invoke-virtual {{v3, v0}}, Landroid/view/ViewGroup;->addView(Landroid/view/View;)V
    invoke-virtual {{p0, v3}}, L{PK}/MainActivity;->setContentView(Landroid/view/View;)V
    if-eqz p1, :fresh
    invoke-virtual {{v0, p1}}, Landroid/webkit/WebView;->restoreState(Landroid/os/Bundle;)Landroid/webkit/WebBackForwardList;
    move-result-object v3
    if-eqz v3, :fresh
    return-void
    :fresh
    const-string v3, "file:///android_asset/index.html"
    invoke-virtual {{v0, v3}}, Landroid/webkit/WebView;->loadUrl(Ljava/lang/String;)V
    return-void
.end method

.method protected onSaveInstanceState(Landroid/os/Bundle;)V
    .locals 1
    invoke-super {{p0, p1}}, Landroid/app/Activity;->onSaveInstanceState(Landroid/os/Bundle;)V
    iget-object v0, p0, L{PK}/MainActivity;->web:Landroid/webkit/WebView;
    invoke-virtual {{v0, p1}}, Landroid/webkit/WebView;->saveState(Landroid/os/Bundle;)Landroid/webkit/WebBackForwardList;
    return-void
.end method

.method protected onActivityResult(IILandroid/content/Intent;)V
    .locals 6
    invoke-super {{p0, p1, p2, p3}}, Landroid/app/Activity;->onActivityResult(IILandroid/content/Intent;)V
    const/4 v0, 0x0
    const/4 v1, 0x1
    if-ne p1, v1, :choose
    const-string v2, "fileSaved(false)"
    const/4 v1, -0x1
    if-ne p2, v1, :tell
    if-eqz p3, :tell
    :try_start
    invoke-virtual {{p3}}, Landroid/content/Intent;->getData()Landroid/net/Uri;
    move-result-object v3
    invoke-virtual {{p0}}, L{PK}/MainActivity;->getContentResolver()Landroid/content/ContentResolver;
    move-result-object v4
    invoke-virtual {{v4, v3}}, Landroid/content/ContentResolver;->openOutputStream(Landroid/net/Uri;)Ljava/io/OutputStream;
    move-result-object v4
    iget-object v3, p0, L{PK}/MainActivity;->pending:Ljava/lang/String;
    const-string v5, "UTF-8"
    invoke-virtual {{v3, v5}}, Ljava/lang/String;->getBytes(Ljava/lang/String;)[B
    move-result-object v3
    invoke-virtual {{v4, v3}}, Ljava/io/OutputStream;->write([B)V
    invoke-virtual {{v4}}, Ljava/io/OutputStream;->close()V
    const-string v2, "fileSaved(true)"
    :try_end
    .catch Ljava/lang/Exception; {{:try_start .. :try_end}} :failed
    goto :tell
    :failed
    move-exception v3
    const-string v2, "fileSaved(false)"
    :tell
    iput-object v0, p0, L{PK}/MainActivity;->pending:Ljava/lang/String;
    iget-object v3, p0, L{PK}/MainActivity;->web:Landroid/webkit/WebView;
    invoke-virtual {{v3, v2, v0}}, Landroid/webkit/WebView;->evaluateJavascript(Ljava/lang/String;Landroid/webkit/ValueCallback;)V
    return-void
    :choose
    iget-object v3, p0, L{PK}/MainActivity;->chooser:Landroid/webkit/ValueCallback;
    if-eqz v3, :done
    invoke-static {{p2, p3}}, Landroid/webkit/WebChromeClient$FileChooserParams;->parseResult(ILandroid/content/Intent;)[Landroid/net/Uri;
    move-result-object v4
    invoke-interface {{v3, v4}}, Landroid/webkit/ValueCallback;->onReceiveValue(Ljava/lang/Object;)V
    iput-object v0, p0, L{PK}/MainActivity;->chooser:Landroid/webkit/ValueCallback;
    :done
    return-void
.end method

.method public onBackPressed()V
    .locals 2
    iget-object v0, p0, L{PK}/MainActivity;->web:Landroid/webkit/WebView;
    invoke-virtual {{v0}}, Landroid/webkit/WebView;->canGoBack()Z
    move-result v1
    if-eqz v1, :leave
    invoke-virtual {{v0}}, Landroid/webkit/WebView;->goBack()V
    return-void
    :leave
    invoke-super {{p0}}, Landroid/app/Activity;->onBackPressed()V
    return-void
.end method
''')
w(f'smali/{PK}/Links.smali',f'''.class public L{PK}/Links;
.super Landroid/webkit/WebViewClient;

.field private final act:Landroid/app/Activity;

.method public constructor <init>(Landroid/app/Activity;)V
    .locals 0
    invoke-direct {{p0}}, Landroid/webkit/WebViewClient;-><init>()V
    iput-object p1, p0, L{PK}/Links;->act:Landroid/app/Activity;
    return-void
.end method

.method public shouldOverrideUrlLoading(Landroid/webkit/WebView;Landroid/webkit/WebResourceRequest;)Z
    .locals 5
    invoke-interface {{p2}}, Landroid/webkit/WebResourceRequest;->getUrl()Landroid/net/Uri;
    move-result-object v0
    invoke-virtual {{v0}}, Landroid/net/Uri;->getScheme()Ljava/lang/String;
    move-result-object v1
    const-string v2, "file"
    invoke-virtual {{v2, v1}}, Ljava/lang/String;->equals(Ljava/lang/Object;)Z
    move-result v3
    if-eqz v3, :open
    const/4 v0, 0x0
    return v0
    :open
    :try_start
    new-instance v1, Landroid/content/Intent;
    const-string v2, "android.intent.action.VIEW"
    invoke-direct {{v1, v2, v0}}, Landroid/content/Intent;-><init>(Ljava/lang/String;Landroid/net/Uri;)V
    iget-object v4, p0, L{PK}/Links;->act:Landroid/app/Activity;
    invoke-virtual {{v4, v1}}, Landroid/app/Activity;->startActivity(Landroid/content/Intent;)V
    :try_end
    .catch Landroid/content/ActivityNotFoundException; {{:try_start .. :try_end}} :none
    goto :done
    :none
    move-exception v1
    :done
    const/4 v0, 0x1
    return v0
.end method
''')
w(f'smali/{PK}/Files.smali',f'''.class public L{PK}/Files;
.super Ljava/lang/Object;
.implements Ljava/lang/Runnable;

.field private final act:L{PK}/MainActivity;

.field private name:Ljava/lang/String;

.field private type:Ljava/lang/String;

.method public constructor <init>(L{PK}/MainActivity;)V
    .locals 0
    invoke-direct {{p0}}, Ljava/lang/Object;-><init>()V
    iput-object p1, p0, L{PK}/Files;->act:L{PK}/MainActivity;
    return-void
.end method

.method public save(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)V
    .locals 1
    .annotation runtime Landroid/webkit/JavascriptInterface;
    .end annotation
    iput-object p1, p0, L{PK}/Files;->name:Ljava/lang/String;
    iput-object p2, p0, L{PK}/Files;->type:Ljava/lang/String;
    iget-object v0, p0, L{PK}/Files;->act:L{PK}/MainActivity;
    iput-object p3, v0, L{PK}/MainActivity;->pending:Ljava/lang/String;
    invoke-virtual {{v0, p0}}, Landroid/app/Activity;->runOnUiThread(Ljava/lang/Runnable;)V
    return-void
.end method

.method public run()V
    .locals 4
    :try_start
    new-instance v0, Landroid/content/Intent;
    const-string v1, "android.intent.action.CREATE_DOCUMENT"
    invoke-direct {{v0, v1}}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V
    const-string v1, "android.intent.category.OPENABLE"
    invoke-virtual {{v0, v1}}, Landroid/content/Intent;->addCategory(Ljava/lang/String;)Landroid/content/Intent;
    iget-object v1, p0, L{PK}/Files;->type:Ljava/lang/String;
    invoke-virtual {{v0, v1}}, Landroid/content/Intent;->setType(Ljava/lang/String;)Landroid/content/Intent;
    const-string v1, "android.intent.extra.TITLE"
    iget-object v2, p0, L{PK}/Files;->name:Ljava/lang/String;
    invoke-virtual {{v0, v1, v2}}, Landroid/content/Intent;->putExtra(Ljava/lang/String;Ljava/lang/String;)Landroid/content/Intent;
    iget-object v1, p0, L{PK}/Files;->act:L{PK}/MainActivity;
    const/4 v2, 0x1
    invoke-virtual {{v1, v0, v2}}, Landroid/app/Activity;->startActivityForResult(Landroid/content/Intent;I)V
    :try_end
    .catch Landroid/content/ActivityNotFoundException; {{:try_start .. :try_end}} :none
    return-void
    :none
    move-exception v0
    return-void
.end method
''')
w(f'smali/{PK}/Chrome.smali',f'''.class public L{PK}/Chrome;
.super Landroid/webkit/WebChromeClient;

.field private final act:L{PK}/MainActivity;

.method public constructor <init>(L{PK}/MainActivity;)V
    .locals 0
    invoke-direct {{p0}}, Landroid/webkit/WebChromeClient;-><init>()V
    iput-object p1, p0, L{PK}/Chrome;->act:L{PK}/MainActivity;
    return-void
.end method

.method public onShowFileChooser(Landroid/webkit/WebView;Landroid/webkit/ValueCallback;Landroid/webkit/WebChromeClient$FileChooserParams;)Z
    .locals 5
    iget-object v0, p0, L{PK}/Chrome;->act:L{PK}/MainActivity;
    iget-object v1, v0, L{PK}/MainActivity;->chooser:Landroid/webkit/ValueCallback;
    const/4 v2, 0x0
    if-eqz v1, :free
    invoke-interface {{v1, v2}}, Landroid/webkit/ValueCallback;->onReceiveValue(Ljava/lang/Object;)V
    :free
    iput-object p2, v0, L{PK}/MainActivity;->chooser:Landroid/webkit/ValueCallback;
    :try_start
    new-instance v3, Landroid/content/Intent;
    const-string v4, "android.intent.action.GET_CONTENT"
    invoke-direct {{v3, v4}}, Landroid/content/Intent;-><init>(Ljava/lang/String;)V
    const-string v4, "android.intent.category.OPENABLE"
    invoke-virtual {{v3, v4}}, Landroid/content/Intent;->addCategory(Ljava/lang/String;)Landroid/content/Intent;
    const-string v4, "*/*"
    invoke-virtual {{v3, v4}}, Landroid/content/Intent;->setType(Ljava/lang/String;)Landroid/content/Intent;
    const/4 v4, 0x2
    invoke-virtual {{v0, v3, v4}}, Landroid/app/Activity;->startActivityForResult(Landroid/content/Intent;I)V
    :try_end
    .catch Landroid/content/ActivityNotFoundException; {{:try_start .. :try_end}} :none
    const/4 v1, 0x1
    return v1
    :none
    move-exception v3
    iput-object v2, v0, L{PK}/MainActivity;->chooser:Landroid/webkit/ValueCallback;
    const/4 v1, 0x0
    return v1
.end method
''')
run=lambda *a:subprocess.run(a,capture_output=True,text=True,cwd=TMP)
r=run('java','-jar',BIN+'apktool_2.9.3.jar','b',W,'-o',TMP+'raw.apk');print('\n'.join(l for l in (r.stdout+r.stderr).split('\n') if l.startswith(('W:','E:','I: Built')) or 'rror' in l))
r=run('java','-jar',BIN+'uber-apk-signer-1.3.0.jar','-a','raw.apk','--overwrite');print('\n'.join(l for l in r.stdout.split('\n') if 'verified' in l or 'rror' in l))
shutil.copy(TMP+'raw.apk',ROOT+'Interview Coach.apk');print(os.path.getsize(TMP+'raw.apk')//1024,'KB')
# Google Play bundle (AAB), not signed: Play needs a key that belongs to the owner
T=TMP+'aab';shutil.rmtree(T,ignore_errors=True);os.makedirs(T)
import zipfile
z=zipfile.ZipFile(BIN+'apktool_2.9.3.jar')
for n,o in(('prebuilt/linux/aapt2_64','aapt2'),): open(f'{T}/{o}','wb').write(z.read(n))
shutil.copy(os.path.expanduser('~/.local/share/apktool/framework/1.apk'),T+'/fw.apk');os.chmod(T+'/aapt2',0o755)
def do(*a):
    r=subprocess.run(a,capture_output=True,text=True,cwd=T)
    if r.returncode: sys.exit(' '.join(a[:4])+'\n'+(r.stdout+r.stderr)[-1500:])
do('./aapt2','compile','--dir',W+'/res','-o','res.zip')
do('./aapt2','link','--proto-format','--auto-add-overlay','-o','base.apk','-I','fw.apk','--manifest',W+'/AndroidManifest.xml','--min-sdk-version','26','--target-sdk-version','36','--version-code',VC,'--version-name',VN,'-R','res.zip')
b=zipfile.ZipFile(T+'/base.apk');m=zipfile.ZipFile(T+'/base.zip','w',zipfile.ZIP_DEFLATED)
for n in b.namelist(): m.writestr('manifest/'+n if n=='AndroidManifest.xml' else n,b.read(n))
m.writestr('dex/classes.dex',zipfile.ZipFile(TMP+'raw.apk').read('classes.dex'));m.write(W+'/assets/index.html','assets/index.html');m.close()
do('java','-jar',BIN+'bundletool.jar','build-bundle','--modules=base.zip','--output=app.aab')
do('java','-jar',BIN+'bundletool.jar','validate','--bundle=app.aab')
shutil.copy(T+'/app.aab',ROOT+'interview-coach-unsigned.aab');print('AAB ok',os.path.getsize(T+'/app.aab')//1024,'KB')
