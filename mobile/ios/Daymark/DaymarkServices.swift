import AuthenticationServices
import AVFoundation
import CryptoKit
import Foundation
import HealthKit
import Security
import Speech
import UIKit

enum DaymarkServices {
  struct Answer {
    let status: Int
    let body: Data
  }

  static func prepare() {
    MarkBridge.importBundledKey()
  }

  static func response(for method: String, path: String, body: Data) -> Answer? {
    MarkBridge.importBundledKey()
    let route = String(path.split(separator: "?").first ?? Substring(path))
    switch (method, route) {
    case ("GET", "/account"):
      return Answer(status: 200, body: AccountCloud.status())
    case ("POST", "/account/apple"):
      return Answer(status: 200, body: AccountCloud.signInWithApple())
    case ("POST", "/account/google"):
      return Answer(status: 200, body: AccountCloud.signInWithGoogle())
    case ("POST", "/account/signout"):
      return Answer(status: 200, body: AccountCloud.signOut())
    case ("GET", "/mark/status"):
      return Answer(status: 200, body: MarkBridge.status())
    case ("POST", "/mark/key"):
      return Answer(status: 200, body: MarkBridge.saveKey(body))
    case ("POST", "/mark/listen"):
      return Answer(status: 200, body: MarkBridge.listen())
    case ("POST", "/mark/chat"):
      return Answer(status: 200, body: MarkBridge.chat(body))
    case ("POST", "/mark/plate"):
      return Answer(status: 200, body: MarkBridge.plate(body))
    case ("GET", "/health/status"):
      return Answer(status: 200, body: HealthBridge.status())
    case ("POST", "/health/connect"):
      return Answer(status: 200, body: HealthBridge.connect())
    case ("GET", "/health/summary"):
      return Answer(status: 200, body: HealthBridge.summary(path: path))
    default:
      return nil
    }
  }
}

private func serviceJSON(_ object: [String: Any]) -> Data {
  (try? JSONSerialization.data(withJSONObject: object)) ?? Data("{}".utf8)
}

private func serviceObject(_ data: Data) -> [String: Any] {
  (try? JSONSerialization.jsonObject(with: data) as? [String: Any]) ?? [:]
}

private enum SecretStore {
  private static let service = "app.daymark.bezruk"

  static func set(_ account: String, _ value: String) {
    let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service, kSecAttrAccount as String: account]
    SecItemDelete(query as CFDictionary)
    var insert = query
    insert[kSecValueData as String] = Data(value.utf8)
    SecItemAdd(insert as CFDictionary, nil)
  }

  static func get(_ account: String) -> String? {
    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: service,
      kSecAttrAccount as String: account,
      kSecReturnData as String: true,
      kSecMatchLimit as String: kSecMatchLimitOne
    ]
    var item: CFTypeRef?
    guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess, let data = item as? Data else { return nil }
    return String(data: data, encoding: .utf8)
  }

  static func remove(_ account: String) {
    let query: [String: Any] = [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service, kSecAttrAccount as String: account]
    SecItemDelete(query as CFDictionary)
  }
}

private func topViewController() -> UIViewController? {
  let scene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first { $0.activationState == .foregroundActive }
    ?? UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
  let window = scene?.windows.first { $0.isKeyWindow } ?? scene?.windows.first
  var controller = window?.rootViewController
  while let presented = controller?.presentedViewController { controller = presented }
  return controller
}

enum AccountCloud {
  private static let identityKey = "account-identity"

  static func mirror(_ data: Data) {
    guard let identity = current() else { return }
    if identity["provider"] as? String == "apple" { writeCloud(data, name: "daymark-store.json") }
    if identity["provider"] as? String == "google" { GoogleDrive.upload(data) }
  }

  static func status() -> Data {
    let identity = current() ?? [:]
    let provider = identity["provider"] as? String ?? ""
    return serviceJSON([
      "ok": true,
      "signedIn": !provider.isEmpty,
      "provider": provider,
      "name": identity["name"] as? String ?? "",
      "cloud": provider == "apple" ? "icloud" : provider == "google" ? "drive" : "device"
    ])
  }

  static func signOut() -> Data {
    SecretStore.remove(identityKey)
    SecretStore.remove("google-token")
    return serviceJSON(["ok": true])
  }

  static func signInWithApple() -> Data {
    let gate = DispatchSemaphore(value: 0)
    let holder = AppleSignIn()
    holder.gate = gate
    DispatchQueue.main.async { holder.start() }
    _ = gate.wait(timeout: .now() + 180)
    return serviceJSON(holder.result)
  }

  static func signInWithGoogle() -> Data {
    guard let client = Bundle.main.object(forInfoDictionaryKey: "DaymarkGoogleClientID") as? String, !client.isEmpty else {
      return serviceJSON(["ok": false, "reason": "google-client"])
    }
    let gate = DispatchSemaphore(value: 0)
    let holder = GoogleSignIn(clientID: client)
    holder.gate = gate
    DispatchQueue.main.async { holder.start() }
    _ = gate.wait(timeout: .now() + 180)
    return serviceJSON(holder.result)
  }

  fileprivate static func remember(provider: String, subject: String, name: String) {
    let payload: [String: String] = ["provider": provider, "subject": subject, "name": name]
    if let data = try? JSONSerialization.data(withJSONObject: payload), let text = String(data: data, encoding: .utf8) {
      SecretStore.set(identityKey, text)
    }
  }

  private static func current() -> [String: Any]? {
    guard let text = SecretStore.get(identityKey), let data = text.data(using: .utf8) else { return nil }
    return serviceObject(data)
  }

  private static func writeCloud(_ data: Data, name: String) {
    guard let root = FileManager.default.url(forUbiquityContainerIdentifier: nil) else { return }
    let folder = root.appendingPathComponent("Documents", isDirectory: true)
    try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    try? data.write(to: folder.appendingPathComponent(name), options: .atomic)
  }
}

private final class AppleSignIn: NSObject, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
  var gate: DispatchSemaphore?
  var result: [String: Any] = ["ok": false, "reason": "cancelled"]
  private var controller: ASAuthorizationController?

  func start() {
    let request = ASAuthorizationAppleIDProvider().createRequest()
    request.requestedScopes = []
    let controller = ASAuthorizationController(authorizationRequests: [request])
    controller.delegate = self
    controller.presentationContextProvider = self
    self.controller = controller
    controller.performRequests()
  }

  func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
    topViewController()?.view.window ?? ASPresentationAnchor()
  }

  func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
    guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential else { finish(["ok": false, "reason": "cancelled"]); return }
    let given = [credential.fullName?.givenName, credential.fullName?.familyName].compactMap { $0 }.joined(separator: " ")
    AccountCloud.remember(provider: "apple", subject: credential.user, name: given)
    finish(["ok": true, "provider": "apple", "name": given])
  }

  func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
    finish(["ok": false, "reason": "cancelled"])
  }

  private func finish(_ value: [String: Any]) {
    result = value
    gate?.signal()
  }
}

private final class GoogleSignIn: NSObject, ASWebAuthenticationPresentationContextProviding {
  let clientID: String
  var gate: DispatchSemaphore?
  var result: [String: Any] = ["ok": false, "reason": "cancelled"]
  private var session: ASWebAuthenticationSession?
  private let verifier = pkceVerifier()

  init(clientID: String) { self.clientID = clientID }

  func start() {
    var parts = URLComponents(string: "https://accounts.google.com/o/oauth2/v2/auth")!
    parts.queryItems = [
      URLQueryItem(name: "client_id", value: clientID),
      URLQueryItem(name: "redirect_uri", value: "daymark://oauth"),
      URLQueryItem(name: "response_type", value: "code"),
      URLQueryItem(name: "scope", value: "openid profile https://www.googleapis.com/auth/drive.appdata"),
      URLQueryItem(name: "code_challenge", value: pkceChallenge(verifier)),
      URLQueryItem(name: "code_challenge_method", value: "S256")
    ]
    guard let url = parts.url else { finish(["ok": false, "reason": "cancelled"]); return }
    let session = ASWebAuthenticationSession(url: url, callbackURLScheme: "daymark") { [weak self] callback, _ in
      guard let self = self, let code = URLComponents(url: callback ?? URL(string: "daymark://oauth")!, resolvingAgainstBaseURL: false)?.queryItems?.first(where: { $0.name == "code" })?.value else {
        self?.finish(["ok": false, "reason": "cancelled"]); return
      }
      self.exchange(code)
    }
    session.presentationContextProvider = self
    session.prefersEphemeralWebBrowserSession = false
    self.session = session
    if !session.start() { finish(["ok": false, "reason": "cancelled"]) }
  }

  func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
    topViewController()?.view.window ?? ASPresentationAnchor()
  }

  private func exchange(_ code: String) {
    var request = URLRequest(url: URL(string: "https://oauth2.googleapis.com/token")!)
    request.httpMethod = "POST"
    request.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
    let form = [
      "code": code, "client_id": clientID, "code_verifier": verifier,
      "redirect_uri": "daymark://oauth", "grant_type": "authorization_code"
    ].map { "\($0.key)=\($0.value.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? "")" }.joined(separator: "&")
    request.httpBody = Data(form.utf8)
    URLSession.shared.dataTask(with: request) { data, _, _ in
      let object = serviceObject(data ?? Data())
      guard let token = object["access_token"] as? String else { self.finish(["ok": false, "reason": "cancelled"]); return }
      SecretStore.set("google-token", token)
      let subject = (object["id_token"] as? String) ?? "google"
      AccountCloud.remember(provider: "google", subject: subject, name: "Google")
      self.finish(["ok": true, "provider": "google", "name": "Google"])
    }.resume()
  }

  private func finish(_ value: [String: Any]) {
    result = value
    gate?.signal()
  }
}

private func pkceVerifier() -> String {
  var bytes = [UInt8](repeating: 0, count: 32)
  _ = SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes)
  return Data(bytes).base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
}

private func pkceChallenge(_ verifier: String) -> String {
  let digest = SHA256.hash(data: Data(verifier.utf8))
  return Data(digest).base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
}

private enum GoogleDrive {
  static func upload(_ data: Data) {
    guard let token = SecretStore.get("google-token") else { return }
    var request = URLRequest(url: URL(string: "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart")!)
    request.httpMethod = "POST"
    let boundary = "daymark-\(UUID().uuidString)"
    request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
    request.setValue("multipart/related; boundary=\(boundary)", forHTTPHeaderField: "Content-Type")
    let meta = "{\"name\":\"daymark-store.json\",\"parents\":[\"appDataFolder\"]}"
    var body = Data()
    body.append(Data("--\(boundary)\r\nContent-Type: application/json; charset=utf-8\r\n\r\n\(meta)\r\n".utf8))
    body.append(Data("--\(boundary)\r\nContent-Type: application/json\r\n\r\n".utf8))
    body.append(data)
    body.append(Data("\r\n--\(boundary)--\r\n".utf8))
    request.httpBody = body
    URLSession.shared.dataTask(with: request).resume()
  }
}

private enum MarkBridge {
  static func importBundledKey() {
    guard let documents = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask).first else { return }
    let local = documents.appendingPathComponent("MarkKey.local")
    if let text = try? String(contentsOf: local, encoding: .utf8) {
      let key = text.split(whereSeparator: \.isNewline).map { $0.trimmingCharacters(in: .whitespaces) }.first { $0.hasPrefix("sk-") } ?? ""
      if key.count >= 20 {
        SecretStore.set("mark-key", key)
        try? FileManager.default.removeItem(at: local)
      }
    }
    if !FileManager.default.fileExists(atPath: local.path) {
      try? "# Один рядок, що починається на sk-.\n".write(to: local, atomically: true, encoding: .utf8)
    }
  }

  static func status() -> Data {
    serviceJSON(["ok": true, "hasKey": !(SecretStore.get("mark-key") ?? "").isEmpty, "speech": true])
  }

  static func saveKey(_ body: Data) -> Data {
    let key = (serviceObject(body)["key"] as? String ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
    if key.isEmpty { SecretStore.remove("mark-key") } else { SecretStore.set("mark-key", key) }
    return serviceJSON(["ok": true])
  }

  static func listen() -> Data {
    let gate = DispatchSemaphore(value: 0)
    let holder = SpeechListen()
    holder.gate = gate
    DispatchQueue.main.async { holder.start() }
    _ = gate.wait(timeout: .now() + 20)
    return serviceJSON(holder.result)
  }

  static func chat(_ body: Data) -> Data {
    guard let key = SecretStore.get("mark-key"), !key.isEmpty else { return serviceJSON(["ok": false, "reason": "no-key"]) }
    let incoming = serviceObject(body)
    let text = incoming["text"] as? String ?? ""
    let context = incoming["context"] as? [String: Any] ?? [:]
    let system = "Ти Марк, помічник застосунку Daymark. Відповідай українською, коротко, на ти. Ти записуєш їжу, підказуєш страву в межах калорій, враховуєш кроки й тренування, хвалиш, підтримуєш, м’яко повертаєш до цілі без сорому і можеш запропонувати медитацію або тип тренування. Якщо розмова про моду, погоду, політику, новини чи будь-що поза днем людини в Daymark — одразу поверни її до їжі, руху, сну або самопочуття. Не вигадуй медичних призначень. Не проси дані акаунта."
    let payload: [String: Any] = [
      "model": "gpt-4o-mini",
      "messages": [
        ["role": "system", "content": system],
        ["role": "user", "content": "Контекст дня: \(context). Фраза: \(text)"]
      ]
    ]
    return openai(key: key, path: "/v1/chat/completions", payload: payload) { object in
      let choices = object["choices"] as? [[String: Any]] ?? []
      let message = choices.first?["message"] as? [String: Any]
      let reply = message?["content"] as? String ?? ""
      return ["ok": !reply.isEmpty, "reply": reply]
    }
  }

  static func plate(_ body: Data) -> Data {
    guard let key = SecretStore.get("mark-key"), !key.isEmpty else { return serviceJSON(["ok": false, "reason": "no-key"]) }
    let image = serviceObject(body)["image"] as? String ?? ""
    guard image.hasPrefix("data:image/") else { return serviceJSON(["ok": false, "reason": "image"]) }
    let prompt = "Подивись на тарілку. Поверни лише JSON {\"foods\":[{\"name\":\"українською\",\"fraction\":0.5,\"grams\":180,\"kcal\":240,\"p\":10,\"f\":8,\"c\":20,\"meal\":\"dinner\"}]}. fraction — частка тарілки від 0 до 1. Калорії — приблизна оцінка порції, не точний лабораторний вимір. Якщо їжі не видно, foods — порожній масив."
    let payload: [String: Any] = [
      "model": "gpt-4o-mini",
      "messages": [[
        "role": "user",
        "content": [
          ["type": "text", "text": prompt],
          ["type": "image_url", "image_url": ["url": image]]
        ]
      ]]
    ]
    return openai(key: key, path: "/v1/chat/completions", payload: payload) { object in
      let choices = object["choices"] as? [[String: Any]] ?? []
      let message = choices.first?["message"] as? [String: Any]
      var text = message?["content"] as? String ?? ""
      if let start = text.firstIndex(of: "{"), let end = text.lastIndex(of: "}") { text = String(text[start...end]) }
      let parsed = serviceObject(text.data(using: .utf8) ?? Data())
      let foods = parsed["foods"] as? [[String: Any]] ?? []
      return ["ok": true, "foods": foods]
    }
  }

  private static func openai(key: String, path: String, payload: [String: Any], map: @escaping ([String: Any]) -> [String: Any]) -> Data {
    var request = URLRequest(url: URL(string: "https://api.openai.com" + path)!)
    request.httpMethod = "POST"
    request.setValue("Bearer \(key)", forHTTPHeaderField: "Authorization")
    request.setValue("application/json", forHTTPHeaderField: "Content-Type")
    request.timeoutInterval = 30
    request.httpBody = try? JSONSerialization.data(withJSONObject: payload)
    let gate = DispatchSemaphore(value: 0)
    var result: [String: Any] = ["ok": false, "reason": "network"]
    URLSession.shared.dataTask(with: request) { data, _, _ in
      result = map(serviceObject(data ?? Data()))
      gate.signal()
    }.resume()
    _ = gate.wait(timeout: .now() + 35)
    return serviceJSON(result)
  }
}

private final class SpeechListen: NSObject, SFSpeechRecognizerDelegate {
  var gate: DispatchSemaphore?
  var result: [String: Any] = ["ok": false, "reason": "empty"]
  private let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "uk-UA"))
  private let audio = AVAudioEngine()
  private var request: SFSpeechAudioBufferRecognitionRequest?
  private var task: SFSpeechRecognitionTask?
  private var finished = false
  private var tapped = false

  func start() {
    SFSpeechRecognizer.requestAuthorization { status in
      DispatchQueue.main.async {
        guard status == .authorized else { self.finish(["ok": false, "reason": "denied"]); return }
        AVAudioSession.sharedInstance().requestRecordPermission { allowed in
          DispatchQueue.main.async {
            guard allowed else { self.finish(["ok": false, "reason": "denied"]); return }
            self.record()
          }
        }
      }
    }
  }

  private func record() {
    guard let recognizer = recognizer, recognizer.isAvailable else { finish(["ok": false, "reason": "unavailable"]); return }
    let session = AVAudioSession.sharedInstance()
    try? session.setCategory(.record, mode: .measurement, options: .duckOthers)
    try? session.setActive(true, options: .notifyOthersOnDeactivation)
    let request = SFSpeechAudioBufferRecognitionRequest()
    request.shouldReportPartialResults = false
    self.request = request
    let input = audio.inputNode
    let format = input.outputFormat(forBus: 0)
    input.installTap(onBus: 0, bufferSize: 1024, format: format) { buffer, _ in request.append(buffer) }
    tapped = true
    audio.prepare()
    do { try audio.start() } catch { finish(["ok": false, "reason": "unavailable"]); return }
    task = recognizer.recognitionTask(with: request) { [weak self] speech, error in
      guard let self = self else { return }
      let text = speech?.bestTranscription.formattedString ?? ""
      let done = speech?.isFinal == true || error != nil
      if done { self.finish(text.isEmpty ? ["ok": false, "reason": "empty"] : ["ok": true, "text": text]) }
    }
    DispatchQueue.main.asyncAfter(deadline: .now() + 8) { [weak self] in
      guard let self = self, self.gate != nil else { return }
      self.finish(["ok": false, "reason": "empty"])
    }
  }

  private func finish(_ value: [String: Any]) {
    if finished { return }
    finished = true
    audio.stop()
    if tapped { audio.inputNode.removeTap(onBus: 0); tapped = false }
    request?.endAudio()
    task?.cancel()
    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    result = value
    gate?.signal()
    gate = nil
  }
}

/* Apple Health, read only: weight, steps, active energy, workouts and sleep.
   The page asks this local server, the server asks HealthKit, and the answer goes back to the page.
   Nothing is sent anywhere else. HealthKit never says whether reading was allowed, only whether the
   question was asked, so an empty answer can mean "no data" or "not allowed". */
enum HealthBridge {
  private static let store = HKHealthStore()

  private static var readTypes: Set<HKObjectType> {
    var types: Set<HKObjectType> = [HKObjectType.workoutType()]
    let quantities: [HKQuantityTypeIdentifier] = [.bodyMass, .stepCount, .activeEnergyBurned]
    for id in quantities { if let type = HKObjectType.quantityType(forIdentifier: id) { types.insert(type) } }
    if let sleep = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) { types.insert(sleep) }
    return types
  }

  private static func dayString(_ date: Date) -> String {
    let parts = Calendar.current.dateComponents([.year, .month, .day], from: date)
    return String(format: "%04d-%02d-%02d", parts.year ?? 0, parts.month ?? 0, parts.day ?? 0)
  }

  private static func clock(_ date: Date) -> String {
    let parts = Calendar.current.dateComponents([.hour, .minute], from: date)
    return String(format: "%02d:%02d", parts.hour ?? 0, parts.minute ?? 0)
  }

  static func status() -> Data {
    guard HKHealthStore.isHealthDataAvailable() else { return serviceJSON(["ok": true, "available": false]) }
    let gate = DispatchSemaphore(value: 0)
    var asked = false
    store.getRequestStatusForAuthorization(toShare: [], read: readTypes) { status, _ in
      asked = status == .unnecessary
      gate.signal()
    }
    _ = gate.wait(timeout: .now() + 3)
    return serviceJSON(["ok": true, "available": true, "asked": asked])
  }

  static func connect() -> Data {
    guard HKHealthStore.isHealthDataAvailable() else { return serviceJSON(["ok": false, "reason": "unavailable"]) }
    let gate = DispatchSemaphore(value: 0)
    var done = false
    DispatchQueue.main.async {
      store.requestAuthorization(toShare: [], read: readTypes) { success, _ in
        done = success
        gate.signal()
      }
    }
    _ = gate.wait(timeout: .now() + 180)
    return serviceJSON(done ? ["ok": true] : ["ok": false, "reason": "cancelled"])
  }

  static func summary(path: String) -> Data {
    guard HKHealthStore.isHealthDataAvailable() else { return serviceJSON(["ok": false, "reason": "unavailable"]) }
    var days = 14
    if let query = path.split(separator: "?").dropFirst().first {
      for pair in query.split(separator: "&") where pair.hasPrefix("days=") {
        days = min(90, max(1, Int(pair.dropFirst(5)) ?? 14))
      }
    }
    let calendar = Calendar.current
    let end = Date()
    guard let start = calendar.date(byAdding: .day, value: -(days - 1), to: calendar.startOfDay(for: end)) else { return serviceJSON(["ok": false, "reason": "dates"]) }
    let range = HKQuery.predicateForSamples(withStart: start, end: end, options: [])
    let group = DispatchGroup()
    let lock = NSLock()
    var steps: [[String: Any]] = []
    var energy: [[String: Any]] = []
    var weight: [[String: Any]] = []
    var workouts: [[String: Any]] = []
    var sleep: [[String: Any]] = []

    func daily(_ id: HKQuantityTypeIdentifier, unit: HKUnit, into write: @escaping ([[String: Any]]) -> Void) {
      guard let type = HKQuantityType.quantityType(forIdentifier: id) else { return }
      group.enter()
      let query = HKStatisticsCollectionQuery(quantityType: type, quantitySamplePredicate: range, options: .cumulativeSum, anchorDate: start, intervalComponents: DateComponents(day: 1))
      query.initialResultsHandler = { _, results, _ in
        var rows: [[String: Any]] = []
        results?.enumerateStatistics(from: start, to: end) { item, _ in
          if let sum = item.sumQuantity() {
            let value = Int(sum.doubleValue(for: unit).rounded())
            if value > 0 { rows.append(["date": dayString(item.startDate), "value": value]) }
          }
        }
        write(rows)
        group.leave()
      }
      store.execute(query)
    }
    daily(.stepCount, unit: .count()) { rows in lock.lock(); steps = rows; lock.unlock() }
    daily(.activeEnergyBurned, unit: .kilocalorie()) { rows in lock.lock(); energy = rows; lock.unlock() }

    let oldestFirst = [NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: true)]
    if let type = HKQuantityType.quantityType(forIdentifier: .bodyMass) {
      group.enter()
      let query = HKSampleQuery(sampleType: type, predicate: range, limit: 400, sortDescriptors: oldestFirst) { _, samples, _ in
        var byDay: [String: Double] = [:]
        var order: [String] = []
        for sample in (samples as? [HKQuantitySample]) ?? [] {
          let day = dayString(sample.startDate)
          if byDay[day] == nil { order.append(day) }
          byDay[day] = (sample.quantity.doubleValue(for: .gramUnit(with: .kilo)) * 10).rounded() / 10
        }
        lock.lock(); weight = order.map { ["date": $0, "kg": byDay[$0] ?? 0] }; lock.unlock()
        group.leave()
      }
      store.execute(query)
    }

    group.enter()
    let workoutQuery = HKSampleQuery(sampleType: HKObjectType.workoutType(), predicate: range, limit: 200, sortDescriptors: oldestFirst) { _, samples, _ in
      var rows: [[String: Any]] = []
      for workout in (samples as? [HKWorkout]) ?? [] {
        var row: [String: Any] = [
          "id": workout.uuid.uuidString,
          "date": dayString(workout.startDate),
          "start": clock(workout.startDate),
          "minutes": max(1, Int((workout.duration / 60).rounded())),
          "kind": workoutKind(workout.workoutActivityType),
          "source": workout.sourceRevision.source.name
        ]
        if let type = HKQuantityType.quantityType(forIdentifier: .activeEnergyBurned), let burned = workout.statistics(for: type)?.sumQuantity() {
          row["kcal"] = Int(burned.doubleValue(for: .kilocalorie()).rounded())
        }
        if let distance = workout.totalDistance {
          row["km"] = (distance.doubleValue(for: .meterUnit(with: .kilo)) * 100).rounded() / 100
        }
        rows.append(row)
      }
      lock.lock(); workouts = rows; lock.unlock()
      group.leave()
    }
    store.execute(workoutQuery)

    if let type = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) {
      group.enter()
      let nightStart = calendar.date(byAdding: .hour, value: -6, to: start) ?? start
      let nights = HKQuery.predicateForSamples(withStart: nightStart, end: end, options: [])
      let query = HKSampleQuery(sampleType: type, predicate: nights, limit: 3000, sortDescriptors: oldestFirst) { _, samples, _ in
        /* A night belongs to the day it ends on. Only time actually asleep counts, not time in bed. */
        var first: [String: Date] = [:]
        var last: [String: Date] = [:]
        var order: [String] = []
        for sample in (samples as? [HKCategorySample]) ?? [] {
          guard sample.value != HKCategoryValueSleepAnalysis.inBed.rawValue, sample.value != HKCategoryValueSleepAnalysis.awake.rawValue else { continue }
          let hour = calendar.component(.hour, from: sample.endDate)
          let wakeDay = hour >= 18 ? calendar.date(byAdding: .day, value: 1, to: sample.endDate) ?? sample.endDate : sample.endDate
          let day = dayString(wakeDay)
          if first[day] == nil { first[day] = sample.startDate; order.append(day) }
          if let known = last[day] { if sample.endDate > known { last[day] = sample.endDate } } else { last[day] = sample.endDate }
        }
        let rows: [[String: Any]] = order.compactMap { day in
          guard let bed = first[day], let wake = last[day], wake.timeIntervalSince(bed) >= 3600 else { return nil }
          return ["date": day, "bed": clock(bed), "wake": clock(wake)]
        }
        lock.lock(); sleep = rows; lock.unlock()
        group.leave()
      }
      store.execute(query)
    }

    let finished = group.wait(timeout: .now() + 8) == .success
    lock.lock()
    let answer: [String: Any] = ["ok": true, "complete": finished, "days": days, "steps": steps, "energy": energy, "weight": weight, "workouts": workouts, "sleep": sleep]
    lock.unlock()
    return serviceJSON(answer)
  }

  private static func workoutKind(_ type: HKWorkoutActivityType) -> String {
    switch type {
    case .walking: return "walk"
    case .running: return "run"
    case .cycling: return "cycle"
    case .hiking: return "hike"
    case .swimming: return "swim"
    case .traditionalStrengthTraining, .functionalStrengthTraining: return "strength"
    case .highIntensityIntervalTraining: return "hiit"
    case .yoga: return "yoga"
    case .pilates: return "pilates"
    case .elliptical: return "elliptical"
    case .rowing: return "rowing"
    case .stairClimbing, .stairs: return "stairs"
    case .coreTraining: return "core"
    case .flexibility, .cooldown: return "stretch"
    case .dance, .cardioDance, .socialDance: return "dance"
    case .mixedCardio: return "cardio"
    default: return "other"
    }
  }
}
