package app.arechat.android;

import android.app.Application;

public class AreApp extends Application {
    @Override
    public void onCreate() {
        super.onCreate();
        Notifier.createChannels(this);
        Notifier.restoreRinger(this);   // 前に 一時解除したまま アプリが 終わっていたら、マナーモードを もどす
        FcmGlue.initFromSaved(this);   // アプリが閉じている間に届く通知を受けるため、起動のたびに Firebase を準備する
    }
}
