package app.arechat.android;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;

import java.util.ArrayList;
import java.util.Map;

/**
 * 通知を「強く」出す係。
 *  ・メッセージ：画面の上にポップアップ＋バイブ。同じチャットの通知は、1つにまとめて（最大5行）出す
 *  ・着信：電話のように鳴りつづける（60秒）＋画面ロック中でも全画面で出る＋「出る／切る」ボタン
 *  ・朝のお知らせ：アラームの音
 *  ・しずか：音もバイブもなし（サーバーが「しずかに」と指定したとき）
 *  ・「おやすみモード」の許可をもらえたときは、着信と朝のお知らせは、おやすみモード中でも鳴らす
 */
public final class Notifier {
    // バイブを「強」にした版（2026-12-06）。チャンネルの設定は あとから かえられないので、名前を v3 に あたらしく した（古い v1・v2 は createChannels で 消す）
    public static final String CH_MSG_ALARM = "msg_alarm_v3";   // 友達・お試し：アラームの音で鳴らす
    public static final String CH_MSG = "msg_v3", CH_CALL = "call_v3", CH_MORNING = "morning_v3", CH_QUIET = "quiet_v2";
    public static final String CH_CALL_DND = "call_dnd_v3", CH_MORNING_DND = "morning_dnd_v3";
    private static final long[] VIB_MSG = {0, 700, 150, 700, 150, 700};
    private static final long[] VIB_CALL = {0, 800, 150, 800, 150, 800, 150, 800, 150, 800, 150, 800};
    private static final long[] VIB_MORNING = {0, 800, 200, 800, 200, 800, 200, 800, 200, 800};
    private static final int MAX_LINES = 5;

    private Notifier() {}

    public static boolean dndGranted(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        return Build.VERSION.SDK_INT >= 23 && nm != null && nm.isNotificationPolicyAccessGranted();
    }

    public static boolean fullScreenAllowed(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 34 && nm != null) return nm.canUseFullScreenIntent();
        return true;
    }

    /** チャンネル（通知の種類ごとの設定）を作る。何度呼んでもよい */
    public static void createChannels(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        for (String old : new String[]{"msg_v2", "call_v2", "morning_v2", "call_dnd_v2", "morning_dnd_v2", "msg_alarm_v1"}) { try { nm.deleteNotificationChannel(old); } catch (RuntimeException e) { /* 消せなくても続ける */ } }
        AudioAttributes note = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
        AudioAttributes ring = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
        AudioAttributes alarm = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
        Uri uNote = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        Uri uRing = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        Uri uAlarm = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);

        nm.createNotificationChannel(channel(c, CH_MSG, R.string.ch_msg, R.string.ch_msg_desc, NotificationManager.IMPORTANCE_HIGH, uNote, note, VIB_MSG, false));
        nm.createNotificationChannel(channel(c, CH_MSG_ALARM, R.string.ch_msg_alarm, R.string.ch_msg_desc, NotificationManager.IMPORTANCE_HIGH, uAlarm, alarm, VIB_MORNING, false));
        nm.createNotificationChannel(channel(c, CH_CALL, R.string.ch_call, R.string.ch_call_desc, NotificationManager.IMPORTANCE_HIGH, uRing, ring, VIB_CALL, false));
        nm.createNotificationChannel(channel(c, CH_MORNING, R.string.ch_morning, R.string.ch_morning_desc, NotificationManager.IMPORTANCE_HIGH, uAlarm, alarm, VIB_MORNING, false));
        nm.createNotificationChannel(channel(c, CH_QUIET, R.string.ch_quiet, R.string.ch_quiet_desc, NotificationManager.IMPORTANCE_DEFAULT, null, null, null, false));
        if (dndGranted(c)) {   // おやすみモードの許可がある人だけ、おやすみモードでも鳴るチャンネルを足す
            nm.createNotificationChannel(channel(c, CH_CALL_DND, R.string.ch_call, R.string.ch_call_desc, NotificationManager.IMPORTANCE_HIGH, uRing, ring, VIB_CALL, true));
            nm.createNotificationChannel(channel(c, CH_MORNING_DND, R.string.ch_morning, R.string.ch_morning_desc, NotificationManager.IMPORTANCE_HIGH, uAlarm, alarm, VIB_MORNING, true));
        }
    }

    private static NotificationChannel channel(Context c, String id, int name, int desc, int importance, Uri sound, AudioAttributes attr, long[] vib, boolean bypassDnd) {
        NotificationChannel ch = new NotificationChannel(id, c.getString(name), importance);
        ch.setDescription(c.getString(desc));
        ch.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
        if (sound != null) ch.setSound(sound, attr); else ch.setSound(null, null);
        if (vib != null) { ch.enableVibration(true); ch.setVibrationPattern(vib); } else ch.enableVibration(false);
        if (importance >= NotificationManager.IMPORTANCE_HIGH) ch.enableLights(true);
        if (bypassDnd) ch.setBypassDnd(true);
        return ch;
    }

    private static String get(Map<String, String> d, String k, String def) {
        String v = d.get(k);
        return v == null || v.isEmpty() ? def : v;
    }

    private static boolean truthy(String s) { return "1".equals(s) || "true".equalsIgnoreCase(s); }

    /** サーバー（GAS）から届いた1件を、通知として出す（または消す） */
    public static void show(Context c, Map<String, String> d) {
        createChannels(c);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        String type = get(d, "type", "msg");
        String room = get(d, "room", "");
        String tag = get(d, "tag", room.isEmpty() ? "are" : "room-" + room);
        SharedPreferences sp = c.getSharedPreferences("are_notif", Context.MODE_PRIVATE);

        if ("clear".equals(type)) {   // 他の端末で読んだ → ここの通知も消す
            nm.cancel(tag, 1);
            sp.edit().remove("l:" + tag).apply();
            return;
        }
        boolean silent = truthy(d.get("silent"));
        if ("mute".equals(sp.getString("tone", ""))) silent = true;   // 管理者・家族：ミュート通知（音もバイブもなし。マナーモードも 触らない）
        boolean call = "call".equals(type) || "emergency".equals(type);
        boolean morning = "morning".equals(type);
        String title = trim(get(d, "title", "ARE"), 80);
        String body = trim(get(d, "body", call ? "着信です。タップして出る" : "新しいメッセージがあります"), 140);

        boolean dnd = dndGranted(c);
        // 音の出し分け（アプリの画面が、利用者の区分に合わせて tone を教えてくれる）
        //   alarm（友達）＝アラームの音。アラームの音量が小さいときは、最大にする
        //   normal（社員）＝ふつうの通知音を、大きくも小さくもない音量（半分くらい）で鳴らす
        //   それ以外（管理者・家族・その他）＝いままでどおり
        String tone = sp.getString("tone", "");
        boolean alarmTone = !silent && !call && !morning && "alarm".equals(tone);
        boolean normalTone = !silent && !call && !morning && "normal".equals(tone);
        String ch = silent ? CH_QUIET : call ? (dnd ? CH_CALL_DND : CH_CALL) : morning ? (dnd ? CH_MORNING_DND : CH_MORNING) : alarmTone ? CH_MSG_ALARM : CH_MSG;
        if (alarmTone) setVolume(c, AudioManager.STREAM_ALARM, 1.0f, 1.0f);
        else if (normalTone) setVolume(c, AudioManager.STREAM_NOTIFICATION, 0.4f, 0.6f);
        // マナーモード・消音を、鳴っている間だけ 解除する（「おやすみモード」の 許可が あるとき）。友達・お試し＝音を最大／社員＝ふつうの音量／着信・朝＝最大
        if (!silent) forceUnmute(c, call ? 62000L : morning ? 25000L : 9000L, call || morning || alarmTone || !normalTone);

        Intent open = new Intent(c, MainActivity.class).setAction(Intent.ACTION_MAIN)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP)
                .putExtra("room", room).putExtra("call", call);
        PendingIntent tap = PendingIntent.getActivity(c, tag.hashCode(), open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        NotificationCompat.Builder b = new NotificationCompat.Builder(c, ch)
                .setSmallIcon(R.drawable.ic_stat)
                .setColor(0xFF4C8DFF)
                .setContentTitle(title)
                .setContentText(body)
                .setContentIntent(tap)
                .setAutoCancel(!call)
                .setPriority(silent ? NotificationCompat.PRIORITY_DEFAULT : NotificationCompat.PRIORITY_HIGH)
                .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
                .setPublicVersion(new NotificationCompat.Builder(c, ch).setSmallIcon(R.drawable.ic_stat).setContentTitle("ARE").setContentText(call ? "着信" : "新しいお知らせ").build())
                .setCategory(call ? NotificationCompat.CATEGORY_CALL : morning ? NotificationCompat.CATEGORY_ALARM : NotificationCompat.CATEGORY_MESSAGE);

        if (!call && !morning) {   // メッセージ：同じチャットの新着を、最大5行ためて、1つの通知にまとめる
            ArrayList<String> lines = loadLines(sp, tag);
            lines.add(body);
            while (lines.size() > MAX_LINES) lines.remove(0);
            saveLines(sp, tag, lines);
            b.setNumber(lines.size());
            if (lines.size() > 1) {
                NotificationCompat.InboxStyle st = new NotificationCompat.InboxStyle().setBigContentTitle(title);
                for (String s : lines) st.addLine(s);
                st.setSummaryText(lines.size() + "件の新着");
                b.setStyle(st);
            } else {
                b.setStyle(new NotificationCompat.BigTextStyle().bigText(body));
            }
            b.setOnlyAlertOnce(false);
        }
        if (call) {
            b.setOngoing(true).setTimeoutAfter(60_000);
            Intent dec = new Intent(c, CallActionReceiver.class).putExtra("tag", tag);
            PendingIntent decline = PendingIntent.getBroadcast(c, tag.hashCode() + 1, dec, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            b.addAction(0, c.getString(R.string.call_accept), tap);
            b.addAction(0, c.getString(R.string.call_decline), decline);
            if (!silent && fullScreenAllowed(c)) b.setFullScreenIntent(tap, true);   // 画面ロック中でも、全画面で出す
        }
        Notification n = b.build();
        if (call && !silent) n.flags |= Notification.FLAG_INSISTENT;   // 切るまで（60秒）、音をくりかえす
        if (Build.VERSION.SDK_INT < 26 && !silent) {   // 古い Android：チャンネルがないので、ここで音とバイブを決める
            n.vibrate = call ? VIB_CALL : morning ? VIB_MORNING : VIB_MSG;
            n.sound = RingtoneManager.getDefaultUri(call ? RingtoneManager.TYPE_RINGTONE : (morning || alarmTone) ? RingtoneManager.TYPE_ALARM : RingtoneManager.TYPE_NOTIFICATION);
        }
        try {
            nm.notify(tag, 1, n);
        } catch (SecurityException e) {
            // 通知の許可がないとき。何もしない
        }
    }

    /** 音量を、最大に対する割合 lo〜hi の間にそろえる（lo=hi=1.0 なら最大にする）。変えられない端末（おやすみモードなど）では、何もしない */
    static void setVolume(Context c, int stream, float lo, float hi) {
        try {
            AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return;
            int max = am.getStreamMaxVolume(stream), cur = am.getStreamVolume(stream);
            if (max <= 0) return;
            int low = Math.round(max * lo), high = Math.round(max * hi), want = cur;
            if (cur < low) want = low;
            else if (cur > high) want = high;
            if (want != cur) am.setStreamVolume(stream, want, 0);
        } catch (RuntimeException e) {
            // 音量を変える許可がない・おやすみモード中：そのまま鳴らす
        }
    }

    private static final android.os.Handler MAIN = new android.os.Handler(android.os.Looper.getMainLooper());
    private static Runnable restoreTask = null;

    /**
     * マナーモード・消音を「いったん」解除して、音量を上げる。holdMs たったら、もとの（マナーモードの）状態にもどす。
     * ・「おやすみモード（通知ポリシー）」の アクセス許可が ないと、OS が ゆるさないので 何もしない（許可の画面は AreBridge.requestDndAccess）
     * ・もとの状態は SharedPreferences にも のこし、アプリが とちゅうで 終わっても、次に 通知／起動したときに もどす
     * @param maxVol true＝着信音・通知音・アラームの音量を 最大に／false＝マナーモードだけ 解除（音量は そのまま）
     */
    public static synchronized void forceUnmute(Context c, long holdMs, boolean maxVol) {
        try {
            if (!dndGranted(c)) return;
            AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return;
            SharedPreferences sp = c.getSharedPreferences("are_notif", Context.MODE_PRIVATE);
            int mode = am.getRingerMode();
            if (!sp.contains("prevRinger")) sp.edit().putInt("prevRinger", mode).apply();   // 重ねて呼ばれても、いちばん最初の状態を おぼえておく
            if (mode != AudioManager.RINGER_MODE_NORMAL) am.setRingerMode(AudioManager.RINGER_MODE_NORMAL);
            if (maxVol) {
                int[] streams = {AudioManager.STREAM_RING, AudioManager.STREAM_NOTIFICATION, AudioManager.STREAM_ALARM};
                for (int st : streams) { try { am.setStreamVolume(st, am.getStreamMaxVolume(st), 0); } catch (RuntimeException e) { /* その音は かえられない */ } }
            } else {
                try { int mx = am.getStreamMaxVolume(AudioManager.STREAM_NOTIFICATION); if (am.getStreamVolume(AudioManager.STREAM_NOTIFICATION) == 0) am.setStreamVolume(AudioManager.STREAM_NOTIFICATION, Math.max(1, Math.round(mx * 0.5f)), 0); } catch (RuntimeException e) { /* 何もしない */ }
            }
            final Context app = c.getApplicationContext();
            if (restoreTask != null) MAIN.removeCallbacks(restoreTask);
            restoreTask = new Runnable() { public void run() { restoreRinger(app); } };
            MAIN.postDelayed(restoreTask, holdMs);
        } catch (RuntimeException e) {
            // 許可が取り消された・端末が ゆるさない：そのまま鳴らす
        }
    }

    /** forceUnmute で かえた マナーモードを、もとに もどす（鳴りおわったあと／次に アプリが 動いたとき） */
    public static synchronized void restoreRinger(Context c) {
        try {
            SharedPreferences sp = c.getSharedPreferences("are_notif", Context.MODE_PRIVATE);
            if (!sp.contains("prevRinger")) return;
            int prev = sp.getInt("prevRinger", AudioManager.RINGER_MODE_NORMAL);
            sp.edit().remove("prevRinger").apply();
            if (!dndGranted(c)) return;
            AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
            if (am != null && am.getRingerMode() != prev) am.setRingerMode(prev);
        } catch (RuntimeException e) { /* もどせなくても つづける */ }
    }

    public static void cancelAll(Context c, String tag) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(tag, 1);
        c.getSharedPreferences("are_notif", Context.MODE_PRIVATE).edit().remove("l:" + tag).apply();
    }

    private static String trim(String s, int n) { return s.length() <= n ? s : s.substring(0, n); }

    static ArrayList<String> loadLines(SharedPreferences sp, String tag) {
        ArrayList<String> out = new ArrayList<>();
        String raw = sp.getString("l:" + tag, "");
        if (!raw.isEmpty()) for (String s : raw.split("\u0001", -1)) out.add(s);
        return out;
    }

    static void saveLines(SharedPreferences sp, String tag, ArrayList<String> lines) {
        sp.edit().putString("l:" + tag, String.join("\u0001", lines)).apply();
    }
}
