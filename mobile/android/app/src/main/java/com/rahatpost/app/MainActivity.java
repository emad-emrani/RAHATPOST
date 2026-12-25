package com.rahatpost.app;

import android.os.Bundle;
import android.util.DisplayMetrics;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.widget.FrameLayout;
import com.getcapacitor.BridgeActivity;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private FrameLayout inlineAdsOverlay;
    private final Map<String, InlineSlotHolder> inlineSlots = new HashMap<>();
    private float density = 1f;
    private int topClipPx = 0;
    private int bottomClipPx = 0;

    private static final class InlineSlotHolder {
        final String slotId;
        final AdView adView;
        int docYPx;
        int widthDp;
        int loadedHeightDp = 0;
        boolean loaded = false;

        InlineSlotHolder(String slotId, AdView adView, int docYPx, int widthDp) {
            this.slotId = slotId;
            this.adView = adView;
            this.docYPx = docYPx;
            this.widthDp = widthDp;
        }
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        DisplayMetrics dm = getResources().getDisplayMetrics();
        density = dm.density > 0 ? dm.density : 1f;
        bottomClipPx = dm.heightPixels;

        if (getBridge() != null && getBridge().getWebView() != null) {
            final WebView webView = getBridge().getWebView();
            webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
            CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);

            try {
                MobileAds.registerWebView(webView);
            } catch (Throwable ignored) {
            }

            setupInlineAdMobOverlay(webView);
        }

        new Thread(() -> MobileAds.initialize(this, initializationStatus -> {})).start();
    }

    private void setupInlineAdMobOverlay(final WebView webView) {
        ViewGroup parent = (ViewGroup) webView.getParent();
        if (parent == null) return;

        inlineAdsOverlay = new FrameLayout(this);
        inlineAdsOverlay.setClipChildren(true);
        inlineAdsOverlay.setClipToPadding(true);
        inlineAdsOverlay.setClickable(false);
        inlineAdsOverlay.setFocusable(false);
        parent.addView(
            inlineAdsOverlay,
            new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        );

        webView.setOnScrollChangeListener((v, scrollX, scrollY, oldScrollX, oldScrollY) -> repositionInlineAds(webView));
        webView.addJavascriptInterface(new RpInlineJsBridge(webView), "rpInlineAdMob");
    }

    private void repositionInlineAds(final WebView webView) {
        if (inlineAdsOverlay == null) return;
        int viewH = webView.getHeight() > 0 ? webView.getHeight() : bottomClipPx;
        int safeTop = Math.max(0, topClipPx);
        int safeBot = bottomClipPx > 120 ? Math.min(viewH, bottomClipPx) : viewH;
        int clipH = Math.max(0, safeBot - safeTop);

        ViewGroup.LayoutParams lp = inlineAdsOverlay.getLayoutParams();
        if (lp instanceof ViewGroup.MarginLayoutParams) {
            ViewGroup.MarginLayoutParams mlp = (ViewGroup.MarginLayoutParams) lp;
            mlp.topMargin = safeTop;
            mlp.height = clipH;
            inlineAdsOverlay.setLayoutParams(mlp);
        }

        int scrollY = webView.getScrollY();
        for (InlineSlotHolder h : inlineSlots.values()) {
            if (!h.loaded) continue;
            int localY = h.docYPx - scrollY - safeTop;
            h.adView.setTranslationY(localY);
        }
    }

    private final class RpInlineJsBridge {
        private final WebView webView;

        RpInlineJsBridge(WebView webView) {
            this.webView = webView;
        }

        @JavascriptInterface
        public void postMessage(final String jsonStr) {
            runOnUiThread(() -> handleCommand(jsonStr));
        }

        private void handleCommand(String jsonStr) {
            try {
                JSONObject obj = new JSONObject(jsonStr);
                String action = obj.optString("action", "");

                if ("clearAll".equals(action)) {
                    for (InlineSlotHolder h : inlineSlots.values()) {
                        if (inlineAdsOverlay != null) inlineAdsOverlay.removeView(h.adView);
                        h.adView.destroy();
                    }
                    inlineSlots.clear();
                    return;
                }

                if ("remove".equals(action)) {
                    String slotId = obj.optString("slotId", "");
                    InlineSlotHolder removed = inlineSlots.remove(slotId);
                    if (removed != null) {
                        if (inlineAdsOverlay != null) inlineAdsOverlay.removeView(removed.adView);
                        removed.adView.destroy();
                    }
                    return;
                }

                if ("upsert".equals(action) && inlineAdsOverlay != null) {
                    final String slotId = obj.optString("slotId", "");
                    final String adUnitId = obj.optString("adUnitId", "");
                    final String format = obj.optString("format", "banner");
                    int docYCss = obj.optInt("y", 200);
                    int widthCss = Math.max(280, obj.optInt("width", 340));
                    int tClipCss = obj.optInt("topClip", 56);
                    int bClipCss = obj.optInt("bottomClip", 0);

                    topClipPx = Math.round(tClipCss * density);
                    if (bClipCss > 120) {
                        bottomClipPx = Math.round(bClipCss * density);
                    }

                    int docYPx = Math.round(docYCss * density);
                    InlineSlotHolder existing = inlineSlots.get(slotId);
                    if (existing != null) {
                        existing.docYPx = docYPx;
                        repositionInlineAds(webView);
                        return;
                    }

                    AdView adView = new AdView(MainActivity.this);
                    adView.setAdUnitId(adUnitId);
                    AdSize adSize = "medium_rectangle".equals(format)
                        ? AdSize.MEDIUM_RECTANGLE
                        : AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(MainActivity.this, widthCss);
                    adView.setAdSize(adSize);
                    adView.setVisibility(View.GONE);

                    FrameLayout.LayoutParams flp = new FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.WRAP_CONTENT,
                        FrameLayout.LayoutParams.WRAP_CONTENT,
                        Gravity.TOP | Gravity.CENTER_HORIZONTAL
                    );
                    inlineAdsOverlay.addView(adView, flp);

                    final InlineSlotHolder holder = new InlineSlotHolder(slotId, adView, docYPx, widthCss);
                    inlineSlots.put(slotId, holder);

                    adView.setAdListener(new AdListener() {
                        @Override
                        public void onAdLoaded() {
                            holder.loaded = true;
                            int hDp = adSize.getHeight() > 0 ? adSize.getHeight() : 62;
                            holder.loadedHeightDp = hDp;
                            adView.setVisibility(View.VISIBLE);
                            repositionInlineAds(webView);
                            notifyJs(slotId, true, hDp);
                        }

                        @Override
                        public void onAdFailedToLoad(LoadAdError err) {
                            holder.loaded = false;
                            adView.setVisibility(View.GONE);
                            notifyJs(slotId, false, 0);
                        }
                    });

                    adView.loadAd(new AdRequest.Builder().build());
                }
            } catch (Throwable ignored) {
            }
        }

        private void notifyJs(String slotId, boolean loaded, int heightCssPx) {
            String safeId = slotId.replace("'", "");
            String js = "window.__rpOnInlineAdMobEvent && window.__rpOnInlineAdMobEvent({slotId:'"
                + safeId + "',loaded:" + (loaded ? "true" : "false") + ",height:" + heightCssPx + "});";
            webView.evaluateJavaScript(js, null);
        }
    }
}
