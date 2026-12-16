package com.elimuapp.ilearn;

import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        getWindow().setFlags(
            WindowManager.LayoutParams.FLAG_SECURE,
            WindowManager.LayoutParams.FLAG_SECURE
        );
        super.onCreate(savedInstanceState);

        WebView webView = getBridge().getWebView();
        webView.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void setSecureScreen(final boolean secure) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        if (secure) {
                            getWindow().setFlags(
                                WindowManager.LayoutParams.FLAG_SECURE,
                                WindowManager.LayoutParams.FLAG_SECURE
                            );
                        } else {
                            getWindow().clearFlags(
                                WindowManager.LayoutParams.FLAG_SECURE
                            );
                        }
                    }
                });
            }
        }, "AndroidSecurity");
    }
}
