import UIKit
import WebKit
import Capacitor
#if canImport(GoogleMobileAds)
import GoogleMobileAds
#endif

#if canImport(GoogleMobileAds)
/// Passthrough clipping container positioned strictly between the sticky top header and bottom navigation bar,
/// so inline scrolling GADBannerView units never overlap the curved top Dynamic Island header or bottom tabs!
final class RpInlineAdsClipOverlayView: UIView {
    override func hitTest(_ point: CGPoint, with event: UIEvent?) -> UIView? {
        guard !isHidden, alpha > 0.01, self.point(inside: point, with: event) else {
            return nil
        }
        for sub in subviews.reversed() where !sub.isHidden && sub.alpha > 0.01 {
            let subPt = sub.convert(point, from: self)
            if sub.point(inside: subPt, with: event), let target = sub.hitTest(subPt, with: event) {
                return target
            }
        }
        return nil
    }
}

final class RpInlineAdSlotEntry: NSObject, GADBannerViewDelegate {
    let slotId: String
    let bannerView: GADBannerView
    var docX: CGFloat
    var docY: CGFloat
    var targetWidth: CGFloat
    var loadedHeight: CGFloat = 0
    var isLoaded: Bool = false
    weak var webView: WKWebView?
    var onLayoutNeeded: (() -> Void)?

    init(slotId: String, bannerView: GADBannerView, docX: CGFloat, docY: CGFloat, targetWidth: CGFloat, webView: WKWebView) {
        self.slotId = slotId
        self.bannerView = bannerView
        self.docX = docX
        self.docY = docY
        self.targetWidth = targetWidth
        self.webView = webView
        super.init()
        self.bannerView.delegate = self
    }

    func bannerViewDidReceiveAd(_ bannerView: GADBannerView) {
        isLoaded = true
        let h = max(50, bannerView.bounds.height > 0 ? bannerView.bounds.height : bannerView.adSize.size.height)
        loadedHeight = h
        bannerView.isHidden = false
        onLayoutNeeded?()
        notifyJs(loaded: true, height: h)
    }

    func bannerView(_ bannerView: GADBannerView, didFailToReceiveAdWithError error: Error) {
        isLoaded = false
        loadedHeight = 0
        bannerView.isHidden = true
        notifyJs(loaded: false, height: 0)
    }

    private func notifyJs(loaded: Bool, height: CGFloat) {
        guard let wv = webView else { return }
        let safeId = slotId.replacingOccurrences(of: "'", with: "")
        let js = "window.__rpOnInlineAdMobEvent && window.__rpOnInlineAdMobEvent({slotId:'\(safeId)',loaded:\(loaded ? "true" : "false"),height:\(Int(height.rounded()))});"
        DispatchQueue.main.async {
            wv.evaluateJavaScript(js, completionHandler: nil)
        }
    }
}

final class RpInlineAdMobCoordinator: NSObject, WKScriptMessageHandler {
    static let shared = RpInlineAdMobCoordinator()

    private weak var attachedWebView: WKWebView?
    private var overlayView: RpInlineAdsClipOverlayView?
    private var scrollObservation: NSKeyValueObservation?
    private var slots: [String: RpInlineAdSlotEntry] = [:]
    private var topClipPt: CGFloat = 104
    private var bottomClipPt: CGFloat = 720

    func attachIfNeeded(rootView: UIView?) {
        guard let root = rootView, let wv = Self.findWKWebView(in: root) else { return }
        if attachedWebView === wv { return }
        attachedWebView = wv

        wv.scrollView.backgroundColor = .white
        wv.backgroundColor = .white

        wv.configuration.userContentController.removeScriptMessageHandler(forName: "rpInlineAdMob")
        wv.configuration.userContentController.add(self, name: "rpInlineAdMob")

        let overlay = RpInlineAdsClipOverlayView(frame: wv.bounds)
        overlay.backgroundColor = .clear
        overlay.clipsToBounds = true
        overlay.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        wv.addSubview(overlay)
        self.overlayView = overlay
        self.bottomClipPt = max(320, wv.bounds.height - 150)

        scrollObservation = wv.scrollView.observe(\.contentOffset, options: [.new]) { [weak self] _, _ in
            self?.repositionAllSlots()
        }
    }

    private static func findWKWebView(in view: UIView) -> WKWebView? {
        if let wv = view as? WKWebView { return wv }
        for sub in view.subviews {
            if let found = findWKWebView(in: sub) { return found }
        }
        return nil
    }

    private func topViewController() -> UIViewController? {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        for scene in scenes {
            if let root = scene.windows.first(where: { $0.isKeyWindow })?.rootViewController ?? scene.windows.first?.rootViewController {
                return root
            }
        }
        return nil
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "rpInlineAdMob",
              let body = message.body as? [String: Any],
              let action = body["action"] as? String else { return }

        if action == "clearAll" {
            for (_, entry) in slots {
                entry.bannerView.removeFromSuperview()
            }
            slots.removeAll()
            return
        }

        if action == "remove" {
            if let slotId = body["slotId"] as? String, let entry = slots.removeValue(forKey: slotId) {
                entry.bannerView.removeFromSuperview()
            }
            return
        }

        if action == "upsert" {
            guard let wv = attachedWebView,
                  let overlay = overlayView,
                  let slotId = body["slotId"] as? String,
                  let adUnitId = body["adUnitId"] as? String else { return }

            let docX = CGFloat((body["x"] as? NSNumber)?.doubleValue ?? 16.0)
            let docY = CGFloat((body["y"] as? NSNumber)?.doubleValue ?? 200.0)
            let width = max(280.0, CGFloat((body["width"] as? NSNumber)?.doubleValue ?? Double(wv.bounds.width - 32.0)))
            let format = (body["format"] as? String) ?? "banner"

            if let tClip = (body["topClip"] as? NSNumber)?.doubleValue, tClip > 0 {
                topClipPt = CGFloat(tClip)
            }
            if let bClip = (body["bottomClip"] as? NSNumber)?.doubleValue, bClip > 120 {
                bottomClipPt = CGFloat(bClip)
            }

            if let existing = slots[slotId] {
                existing.docX = docX
                existing.docY = docY
                existing.targetWidth = width
                repositionAllSlots()
                return
            }

            let adSize: GADAdSize = (format == "medium_rectangle")
                ? GADAdSizeMediumRectangle
                : GADCurrentOrientationAnchoredAdaptiveBannerAdSizeWithWidth(width)

            let banner = GADBannerView(adSize: adSize)
            banner.adUnitID = adUnitId
            banner.rootViewController = topViewController()
            banner.isHidden = true
            overlay.addSubview(banner)

            let entry = RpInlineAdSlotEntry(
                slotId: slotId,
                bannerView: banner,
                docX: docX,
                docY: docY,
                targetWidth: width,
                webView: wv
            )
            entry.onLayoutNeeded = { [weak self] in
                self?.repositionAllSlots()
            }
            slots[slotId] = entry
            repositionAllSlots()
            banner.load(GADRequest())
        }
    }

    private func repositionAllSlots() {
        guard let wv = attachedWebView, let overlay = overlayView else { return }
        let totalH = wv.bounds.height
        let safeTop = max(wv.safeAreaInsets.top, topClipPt)
        let safeBot = min(totalH - wv.safeAreaInsets.bottom, bottomClipPt)
        let clipHeight = max(0, safeBot - safeTop)
        overlay.frame = CGRect(x: 0, y: safeTop, width: wv.bounds.width, height: clipHeight)

        let offsetY = wv.scrollView.contentOffset.y
        let insetTop = wv.scrollView.adjustedContentInset.top

        for (_, entry) in slots where entry.isLoaded {
            let adSize = entry.bannerView.adSize.size
            let w = adSize.width > 0 ? adSize.width : entry.targetWidth
            let h = entry.loadedHeight > 0 ? entry.loadedHeight : max(50, adSize.height)
            let centeredX = max(8, (wv.bounds.width - w) / 2.0)
            let viewportY = entry.docY - (offsetY + insetTop)
            let localY = viewportY - safeTop
            entry.bannerView.frame = CGRect(x: centeredX, y: localY, width: w, height: h)
        }
    }
}
#endif

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        #if canImport(GoogleMobileAds)
        GADMobileAds.sharedInstance().start(completionHandler: nil)
        #endif
        scheduleInlineBridgeAttach()
        return true
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        scheduleInlineBridgeAttach()
    }

    private func scheduleInlineBridgeAttach() {
        #if canImport(GoogleMobileAds)
        for delay in [0.35, 1.2, 2.5] {
            DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in
                let root = self?.window?.rootViewController?.view
                    ?? UIApplication.shared.connectedScenes
                        .compactMap { $0 as? UIWindowScene }
                        .flatMap { $0.windows }
                        .first?.rootViewController?.view
                RpInlineAdMobCoordinator.shared.attachIfNeeded(rootView: root)
            }
        }
        #endif
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }
}
