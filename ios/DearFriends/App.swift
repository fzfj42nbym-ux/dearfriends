import UIKit
import WebKit
import UserNotifications

@main
final class FriendsApp: UIResponder, UIApplicationDelegate, UNUserNotificationCenterDelegate {
    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        UNUserNotificationCenter.current().delegate = self
        application.shortcutItems = Room.allCases.map { room in
            UIApplicationShortcutItem(type: room.rawValue, localizedTitle: room.title,
                localizedSubtitle: nil, icon: UIApplicationShortcutIcon(systemImageName: room.icon), userInfo: nil)
        }
        return true
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter,
                                willPresent notification: UNNotification,
                                withCompletionHandler completion: @escaping (UNNotificationPresentationOptions) -> Void) {
        completion([.banner, .list, .sound])
    }

    func userNotificationCenter(_ center: UNUserNotificationCenter,
                                didReceive response: UNNotificationResponse,
                                withCompletionHandler completion: @escaping () -> Void) {
        let destination = Room.notification(response)
        DispatchQueue.main.async {
            defer { completion() }
            guard let destination else { return }
            for scene in UIApplication.shared.connectedScenes {
                (scene.delegate as? HouseScene)?.show(destination)
            }
        }
    }
}

enum Room: String, CaseIterable {
    case chat, events, gallery, help

    // Never use arbitrary URLs or JavaScript supplied by a notification.
    static func notification(_ response: UNNotificationResponse) -> Room? {
        guard response.actionIdentifier == UNNotificationDefaultActionIdentifier,
              let kind = response.notification.request.content.userInfo["kind"] as? String else { return nil }
        switch kind {
        case "chat", "messages": return .chat
        case "events": return .events
        case "help": return .help
        default: return nil
        }
    }
    var title: String {
        switch self {
        case .chat: return "Чат"
        case .events: return "События"
        case .gallery: return "Галерея"
        case .help: return "Помощь"
        }
    }
    var icon: String {
        switch self {
        case .chat: return "bubble.left.and.bubble.right"
        case .events: return "calendar"
        case .gallery: return "photo"
        case .help: return "hand.raised"
        }
    }
}

final class HouseScene: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private let house = HouseController()

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession,
               options connectionOptions: UIScene.ConnectionOptions) {
        guard let scene = scene as? UIWindowScene else { return }
        house.room = connectionOptions.notificationResponse.flatMap { Room.notification($0) }
            ?? connectionOptions.shortcutItem.flatMap { Room(rawValue: $0.type) }
        let window = UIWindow(windowScene: scene)
        window.rootViewController = house
        self.window = window
        window.makeKeyAndVisible()
    }

    func windowScene(_ windowScene: UIWindowScene, performActionFor shortcutItem: UIApplicationShortcutItem,
                     completionHandler: @escaping (Bool) -> Void) {
        guard let room = Room(rawValue: shortcutItem.type) else { completionHandler(false); return }
        house.open(room)
        completionHandler(true)
    }

    func show(_ destination: Room) { house.open(destination) }

    func sceneWillResignActive(_ scene: UIScene) { house.cover.isHidden = false }
    func sceneDidBecomeActive(_ scene: UIScene) {
        house.cover.isHidden = true
        #if DEBUG && targetEnvironment(simulator)
        if ProcessInfo.processInfo.arguments.contains("-TestPush") {
            UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { _, _ in }
        }
        #endif
    }
}

final class HouseController: UIViewController, WKNavigationDelegate, WKUIDelegate {
    var room: Room?
    let cover = UIImageView()
    private let web = WKWebView(frame: .zero, configuration: WKWebViewConfiguration())
    private let spinner = UIActivityIndicatorView(style: .large)
    private let retry = UIButton(type: .system)
    private let home = "https://dearfriends.ru/"

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.13, green: 0.30, blue: 0.51, alpha: 1)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsBackForwardNavigationGestures = true
        web.isOpaque = false
        retry.setTitle("Дом недоступен. Повторить", for: .normal)
        retry.tintColor = .white
        retry.addTarget(self, action: #selector(loadHome), for: .touchUpInside)
        spinner.color = .white
        cover.backgroundColor = view.backgroundColor
        cover.image = UIImage(systemName: "house.fill")
        cover.contentMode = .center
        cover.tintColor = .white
        cover.isHidden = true
        for item in [web, spinner, retry, cover] as [UIView] {
            item.translatesAutoresizingMaskIntoConstraints = false
            view.addSubview(item)
            if item === web || item === cover {
                let area = item === web ? view.safeAreaLayoutGuide : view.layoutMarginsGuide
                NSLayoutConstraint.activate([
                    item.topAnchor.constraint(equalTo: item === web ? area.topAnchor : view.topAnchor),
                    item.bottomAnchor.constraint(equalTo: item === web ? area.bottomAnchor : view.bottomAnchor),
                    item.leadingAnchor.constraint(equalTo: item === web ? area.leadingAnchor : view.leadingAnchor),
                    item.trailingAnchor.constraint(equalTo: item === web ? area.trailingAnchor : view.trailingAnchor)
                ])
            } else {
                item.centerXAnchor.constraint(equalTo: view.centerXAnchor).isActive = true
                item.centerYAnchor.constraint(equalTo: view.centerYAnchor).isActive = true
            }
        }
        loadHome()
    }

    @objc private func loadHome() {
        retry.isHidden = true
        spinner.startAnimating()
        let suffix = room.map { "#" + $0.rawValue } ?? ""
        web.load(URLRequest(url: URL(string: home + suffix)!))
    }

    func open(_ destination: Room) {
        room = destination
        if web.url == nil || !retry.isHidden { loadHome(); return }
        if !web.isLoading {
            room = nil
            web.evaluateJavaScript("location.hash = '\(destination.rawValue)'")
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if action.targetFrame?.isMainFrame == false && ["about:blank", "about:srcdoc"].contains(url.absoluteString) {
            decisionHandler(.allow)
            return
        }
        if url.scheme == "https", url.host == "dearfriends.ru", (url.port ?? 443) == 443 {
            if action.targetFrame == nil {
                decisionHandler(.cancel)
                webView.load(action.request)
            } else { decisionHandler(.allow) }
            return
        }
        decisionHandler(.cancel)
        if action.navigationType == .linkActivated, ["https", "mailto", "tel"].contains(url.scheme ?? "") {
            UIApplication.shared.open(url)
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse,
                 decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        if response.isForMainFrame, let http = response.response as? HTTPURLResponse, http.statusCode >= 400 {
            spinner.stopAnimating()
            retry.isHidden = false
            decisionHandler(.cancel)
        } else {
            decisionHandler(.allow)
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        spinner.stopAnimating()
        retry.isHidden = true
        if let room, webView.url?.fragment != room.rawValue { open(room) }
        room = nil
    }
    private func failed(_ error: Error) {
        guard (error as NSError).code != NSURLErrorCancelled else { return }
        spinner.stopAnimating()
        retry.isHidden = false
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { failed(error) }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { failed(error) }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { loadHome() }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let dialog = UIAlertController(title: "Dear Friends", message: message, preferredStyle: .alert)
        dialog.addAction(UIAlertAction(title: "Отмена", style: .cancel) { _ in completionHandler(false) })
        dialog.addAction(UIAlertAction(title: "Да", style: .default) { _ in completionHandler(true) })
        present(dialog, animated: true)
    }
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let dialog = UIAlertController(title: "Dear Friends", message: message, preferredStyle: .alert)
        dialog.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(dialog, animated: true)
    }
}
