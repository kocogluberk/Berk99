package com.devre3b.app;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** HTML belgesini Android'in yazdırma penceresine verir (yazıcı ya da "PDF olarak kaydet"). */
@CapacitorPlugin(name = "HtmlPrint")
public class HtmlPrintPlugin extends Plugin {

    // yazdırma bitene kadar sayfa bellekte kalmalı
    private WebView page;

    @PluginMethod
    public void print(PluginCall call) {
        String html = call.getString("html");
        if (html == null) {
            call.reject("html");
            return;
        }
        String name = call.getString("name", "Arcyra");
        String paper = call.getString("paper", "A4");
        boolean landscape = Boolean.TRUE.equals(call.getBoolean("landscape", false));
        getActivity().runOnUiThread(() -> {
            WebView w = new WebView(getActivity());
            w.setWebViewClient(new WebViewClient() {
                private boolean done = false;

                @Override
                public void onPageFinished(WebView view, String url) {
                    if (done) return;
                    done = true;
                    PrintAttributes.MediaSize size = "A3".equals(paper)
                        ? PrintAttributes.MediaSize.ISO_A3
                        : "Letter".equals(paper) ? PrintAttributes.MediaSize.NA_LETTER : PrintAttributes.MediaSize.ISO_A4;
                    PrintAttributes attrs = new PrintAttributes.Builder()
                        .setMediaSize(landscape ? size.asLandscape() : size.asPortrait())
                        .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                        .build();
                    try {
                        PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                        pm.print(name, view.createPrintDocumentAdapter(name), attrs);
                        call.resolve(new JSObject());
                    } catch (RuntimeException e) {
                        call.reject(e.getMessage());
                    }
                }
            });
            page = w;
            w.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
        });
    }
}
