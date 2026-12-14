package com.gasarios.brigade;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.webkit.WebViewAssetLoader;

/**
 * 앱 전체가 이 화면 하나다.
 * 화면 가득 웹뷰(앱 안의 작은 브라우저)를 띄우고, game 폴더의 index.html을 연다.
 * 실제 게임 로직은 전부 game 폴더의 자바스크립트에 있다.
 */
public class MainActivity extends Activity {

    // 앱 안의 파일을 이 가상 주소로 연다. (file:// 로 열면 저장 기능 등에 제약이 생긴다)
    private static final String GAME_URL = "https://appassets.androidplatform.net/assets/index.html";

    private static final int REQ_PICK_IMAGE = 1001;

    private WebView webView;
    private ValueCallback<Uri[]> pendingFileCallback;   // 갤러리에서 그림을 고르는 중일 때 결과를 돌려줄 곳

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // 가상 주소 요청을 앱 안의 파일(assets)로 연결해 주는 도우미
        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView = new WebView(this);
        webView.setBackgroundColor(0xFF1B1712);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);      // 게임 코드 실행
        settings.setDomStorageEnabled(true);      // 세이브 데이터 저장(localStorage)
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);     // 갤러리에서 고른 그림을 읽으려면 필요
        settings.setMediaPlaybackRequiresUserGesture(false);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }
        });

        // 게임에서 '일러스트 바꾸기'를 누르면 갤러리(사진 선택 화면)를 연다
        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (pendingFileCallback != null) pendingFileCallback.onReceiveValue(null);
                pendingFileCallback = callback;
                try {
                    Intent intent = params.createIntent();
                    startActivityForResult(intent, REQ_PICK_IMAGE);
                } catch (Exception e) {
                    pendingFileCallback = null;
                    return false;
                }
                return true;
            }
        });

        // 상태 표시줄·카메라 구멍 등에 게임 화면이 가려지지 않도록 여백을 준다.
        FrameLayout root = new FrameLayout(this);
        root.addView(webView);
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets bars = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            } else {
                v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                        insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            }
            return insets;
        });
        setContentView(root);

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState);
        } else {
            webView.loadUrl(GAME_URL);
        }
    }

    // 전체 화면일 때만 상태 표시줄·내비게이션 바를 숨긴다. 분할 화면에서는 그대로 둔다.
    private void updateSystemBars() {
        boolean fullScreen = !isInMultiWindowMode();
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c == null) return;
            if (fullScreen) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            } else {
                c.show(WindowInsets.Type.systemBars());
            }
        } else {
            View decor = getWindow().getDecorView();
            if (fullScreen) {
                decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
            } else {
                decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
            }
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) updateSystemBars();
    }

    @Override
    public void onMultiWindowModeChanged(boolean isInMultiWindowMode) {
        super.onMultiWindowModeChanged(isInMultiWindowMode);
        updateSystemBars();
    }

    // 갤러리에서 그림을 고르고 돌아왔을 때
    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_PICK_IMAGE) {
            if (pendingFileCallback != null) {
                pendingFileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
                pendingFileCallback = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    // 뒤로 가기: 게임 안의 팝업이 열려 있으면 그것만 닫는다.
    // 닫을 게 없으면 앱을 끄지 않고 뒤로 보낸다 (방치형이라 다시 열면 그대로 이어진다).
    @Override
    public void onBackPressed() {
        if (webView == null) { super.onBackPressed(); return; }
        webView.evaluateJavascript("(window.onAndroidBack && window.onAndroidBack()) ? 'yes' : 'no'", result -> {
            if (result == null || !result.contains("yes")) moveTaskToBack(true);
        });
    }

    // 앱이 완전히 가려지면 게임을 멈춰 배터리를 아낀다.
    // 분할 화면처럼 보이는 상태에서는 계속 돈다. 멈춘 동안의 진행은 게임 쪽에서 시간 차이로 계산한다.
    @Override
    protected void onPause() {
        super.onPause();
        if (webView != null) webView.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
