package dev.deadzone.game;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.res.AssetManager;
import android.util.Log;
import android.view.ViewGroup;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.Button;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;
import java.util.Locale;

/** Local assets only. The app neither requests Internet access nor exposes a JS bridge. */
public final class DeadzoneActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/game/index.html";
    private static final String TAG = "Deadzone";
    private static final String KEY_SAFE = "safeGraphics";
    private WebView page;
    private boolean safe;
    private boolean paused;

    private boolean active(WebView view) {
        return view == page && !isFinishing() && !isDestroyed();
    }

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        ActivityManager am = getSystemService(ActivityManager.class);
        safe = (am != null && am.isLowRamDevice()) || (saved != null && saved.getBoolean(KEY_SAFE));
        launch();
    }

    private void launch() {
        if (page != null || isFinishing() || isDestroyed()) return;
        try {
            page = new WebView(this);
            page.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true);
            page.setSaveEnabled(false);
            page.setOverScrollMode(View.OVER_SCROLL_NEVER);
            page.setBackgroundColor(Color.rgb(18, 23, 24));
            WebSettings settings = page.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);
            settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            page.setWebViewClient(new WebViewClient() {
                @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                    return !local(req.getUrl());
                }

                @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                    Uri uri = req.getUrl();
                    if (!local(uri) || !"GET".equals(req.getMethod())) return missing();
                    String entry = uri.getPath().substring("/game/".length());
                    if (entry.isEmpty()) entry = "index.html";
                    if (entry.contains("..") || entry.contains("\\") || entry.startsWith("/")) return missing();
                    try {
                        InputStream in = getAssets().open("game/" + entry, AssetManager.ACCESS_STREAMING);
                        String type = mime(entry);
                        String encoding = (type.startsWith("text/") || type.endsWith("json")) ? "UTF-8" : null;
                        return new WebResourceResponse(type, encoding, 200, "OK",
                            Collections.singletonMap("Cache-Control", "no-store"), in);
                    } catch (IOException err) { return missing(); }
                }

                @Override public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError error) {
                    if (!req.isForMainFrame() || !active(view)) return;
                    Log.w(TAG, "Main page load failed, WebView code " + error.getErrorCode());
                    recover(view, "Could not open the game.");
                }

                @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                    // Never call evaluateJavascript, stopLoading or reload on a dead renderer.
                    if (active(view)) {
                        Log.w(TAG, "Renderer closed. Crashed=" + detail.didCrash() + ", safe=" + safe);
                        recover(view, detail.didCrash() ? "The game renderer stopped." : "Android closed the renderer to free memory.");
                    }
                    return true;
                }
            });
            setContentView(page);
            immersive();
            if (paused) page.onPause();
            page.loadUrl(safe ? START + "?safe=1" : START);
        } catch (RuntimeException e) {
            Log.e(TAG, "WebView initialization failed", e);
            recover(page, "Update Android System WebView and restart the game.");
        }
    }

    private static boolean local(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getAuthority()) &&
            uri.getPath() != null && uri.getPath().startsWith("/game/");
    }

    private static WebResourceResponse missing() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private static String mime(String filename) {
        String ext = filename.substring(filename.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (ext) {
            case "wasm": return "application/wasm";
            case "html": return "text/html";
            case "js": case "mjs": return "text/javascript";
            case "css": return "text/css";
            case "json": return "application/json";
            case "webmanifest": return "application/manifest+json";
            case "glb": return "model/gltf-binary";
            case "gltf": return "model/gltf+json";
            case "woff": case "woff2": case "ttf": case "otf": return "font/" + ext;
            case "png": case "webp": case "avif": return "image/" + ext;
            case "jpg": case "jpeg": return "image/jpeg";
            case "svg": return "image/svg+xml";
            case "mp3": return "audio/mpeg";
            case "m4a": return "audio/mp4";
            case "wav": case "ogg": case "aac": return "audio/" + ext;
            default: return "application/octet-stream";
        }
    }

    private void releasePage() {
        WebView old = page;
        page = null;
        if (old == null) return;
        // Android requires removal from the view hierarchy before destroying a WebView.
        if (old.getParent() instanceof ViewGroup) ((ViewGroup) old.getParent()).removeView(old);
        try {
            old.destroy();
        } catch (RuntimeException failure) {
            Log.w(TAG, "Renderer already unavailable during cleanup", failure);
        }
    }

    private void recover(WebView source, String message) {
        if (!active(source)) return;
        safe = true;
        releasePage();
        Button retry = new Button(this);
        retry.setText(message + "\n\nTap to restart with reduced graphics.");
        retry.setAllCaps(false);
        retry.setPadding(40, 40, 40, 40);
        retry.setTextColor(Color.WHITE);
        retry.setBackgroundColor(Color.rgb(18, 23, 24));
        retry.setOnClickListener(v -> {
            v.setEnabled(false);
            launch();
        });
        setContentView(retry);
    }

    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controller.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN |
                View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) immersive();
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        out.putBoolean(KEY_SAFE, safe);
        super.onSaveInstanceState(out);
    }

    @Override protected void onPause() {
        paused = true;
        WebView current = page;
        if (current != null && active(current)) {
            try {
                current.evaluateJavascript("window.dispatchEvent(new Event('blur'))", null);
                if (active(current)) current.onPause();
            } catch (RuntimeException e) {
                Log.w(TAG, "Game renderer failed to pause", e);
                recover(current, "Could not suspend the game.");
            }
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        paused = false;
        WebView current = page;
        if (current != null && active(current)) {
            try {
                current.onResume();
            } catch (RuntimeException e) {
                Log.w(TAG, "Game renderer failed to resume", e);
                recover(current, "Could not resume the game.");
            }
        }
        immersive();
    }

    @Override protected void onDestroy() {
        releasePage();
        super.onDestroy();
    }
}
