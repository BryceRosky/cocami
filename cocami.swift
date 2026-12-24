import AppKit
@preconcurrency import WebKit


// Package the same mascot used by the welcome screen in the supported ICNS sizes.
func icon(_ source: String, _ target: String) {
    let png = NSImage(contentsOfFile: source)!
    var data = Data()
    func number(_ n: Int) -> Data {
        var i = UInt32(n).bigEndian
        return Data(bytes: &i, count: 4)
    }
    for (kind, size) in [("icp4",16),("icp5",32),("icp6",64),("ic07",128),("ic08",256),("ic09",512),("ic10",1024)] {
        let bmp = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size,
            bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
            colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
        let g = NSGraphicsContext(bitmapImageRep: bmp)!
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = g
        let s = CGFloat(size) / 1024
        g.cgContext.scaleBy(x: s, y: s)
        g.cgContext.setShadow(offset: CGSize(width: 0, height: -12*s), blur: 22*s, color: NSColor.black.withAlphaComponent(0.18).cgColor)
        let rect = NSRect(x: 86, y: 86, width: 852, height: 852)
        let mask = NSBezierPath(roundedRect: rect, xRadius: 190, yRadius: 190)
        NSColor.white.setFill()
        mask.fill()
        g.cgContext.setShadow(offset: .zero, blur: 0, color: nil)
        mask.addClip()
        g.imageInterpolation = .high
        png.draw(in: rect)
        NSGraphicsContext.restoreGraphicsState()
        let bytes = bmp.representation(using: .png, properties: [:])!
        data.append(Data(kind.utf8) + number(8 + bytes.count) + bytes)
    }
    try! (Data("icns".utf8) + number(8 + data.count) + data).write(to: URL(fileURLWithPath: target))
}

final class Desk: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate, NSWindowDelegate {
    var window:NSWindow!
    var view:WKWebView!
    var worker:Process?
    var stream=Pipe()
    var input=Pipe()
    var partial=Data()
    var busy=false
    var closing=false
    var resources:URL { Bundle.main.resourceURL! }
    func applicationDidFinishLaunching(_ notification: Notification) {
        let main=NSMenu()
        func menu(_ title:String,_ items:[(String,String,String)]) {
            let parent=NSMenuItem()
            let sub=NSMenu(title:title)
            for (t,sel,key) in items {
                let entry=NSMenuItem(title:t,action:NSSelectorFromString(sel),keyEquivalent:key)
                if sel=="shortcut:" { entry.target=self;entry.representedObject=key }
                sub.addItem(entry)
            }
            parent.submenu=sub;main.addItem(parent)
        }
        menu("cocami",[("关于 cocami","orderFrontStandardAboutPanel:",""),("隐藏 cocami","hide:","h"),("退出 cocami","terminate:","q")])
        menu("文件",[("新对话","shortcut:","n"),("添加文件夹","shortcut:","o"),("关闭窗口","performClose:","w")])
        menu("编辑",[("撤销","undo:","z"),("重做","redo:","Z"),("剪切","cut:","x"),("复制","copy:","c"),("粘贴","paste:","v"),("全选","selectAll:","a"),("搜索对话","shortcut:","k")])
        menu("窗口",[("最小化","performMiniaturize:","m"),("显示或隐藏侧栏","shortcut:","b"),("Planner 摘要","shortcut:","j")])
        NSApp.mainMenu=main
        let conf=WKWebViewConfiguration()
        conf.websiteDataStore = .nonPersistent()
        conf.userContentController.add(self,name:"desk")
        view=WKWebView(frame:.zero,configuration:conf)
        view.navigationDelegate=self
        view.allowsBackForwardNavigationGestures=false
        let frame=NSScreen.main?.visibleFrame.size ?? CGSize(width:1280,height:800)
        window=NSWindow(contentRect:NSRect(x:0,y:0,width:min(1340,frame.width*0.93),height:min(866,frame.height*0.92)),styleMask:[.titled,.closable,.resizable,.miniaturizable,.fullSizeContentView],backing:.buffered,defer:false)
        window.delegate=self
        window.isReleasedWhenClosed=false;window.title="cocami"
        window.titleVisibility = .hidden;window.titlebarAppearsTransparent=true
        window.minSize=NSSize(width:840,height:555)
        window.contentView=view
        window.center();window.setFrameAutosaveName("cocamiMain")
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
        view.loadFileURL(resources.appendingPathComponent("index.html"),allowingReadAccessTo:resources)
        NSEvent.addLocalMonitorForEvents(matching:.leftMouseDown){[weak self] ev in
            guard let self=self,let win=self.window,ev.window==win,win.attachedSheet==nil else{return ev}
            let loc=ev.locationInWindow
            if win.contentView!.bounds.height-loc.y < 9 && loc.x>140 && loc.x<win.frame.width-95 {
                if ev.clickCount==2 {win.performZoom(nil)} else {win.performDrag(with:ev)}
                return nil
            }
            return ev
        }
    }
    @objc func shortcut(_ item:NSMenuItem) {
        deliver(["type":"shortcut","key":item.representedObject as! String])
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,decisionHandler: @escaping (WKNavigationActionPolicy)->Void){
        if action.request.url?.standardizedFileURL==resources.appendingPathComponent("index.html").standardizedFileURL {decisionHandler(.allow)}
        else {decisionHandler(.cancel)}
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView){webView.reload()}
    func deliver(_ obj:[String:Any]){
        if let data=try? JSONSerialization.data(withJSONObject:obj){emit(data)}
    }
    func emit(_ line:Data){
        guard !closing, let str=String(data:line,encoding:.utf8) else{return}
        view.evaluateJavaScript("window.receive("+str+")",completionHandler:nil)
    }
    func start() -> Bool {
        if let w=worker,w.isRunning {return true}
        let p=Process()
        var env=ProcessInfo.processInfo.environment
        let home=FileManager.default.homeDirectoryForCurrentUser.path
        let inherited=(env["PATH"] ?? "").split(separator:":").map(String.init).filter{$0.hasPrefix("/")}
        let bins=[home+"/.local/bin","/opt/homebrew/opt/node@24/bin","/usr/local/opt/node@24/bin","/opt/homebrew/bin","/usr/local/bin","/usr/bin","/bin","/usr/sbin","/sbin"]+inherited
        env["PATH"]=bins.joined(separator:":")
        env["LANG"]="en_US.UTF-8"
        guard let node=bins.map({$0+"/node"}).first(where:{FileManager.default.isExecutableFile(atPath:$0)}) else {
            deliver(["type":"error","message":"找不到 Node.js。请安装 Node.js 24 或更高版本。"]);return false
        }
        input=Pipe();stream=Pipe()
        p.executableURL=URL(fileURLWithPath:node)
        p.arguments=["--no-warnings",resources.appendingPathComponent("engine.mjs").path]
        p.environment=env;p.currentDirectoryURL=resources
        p.standardInput=input;p.standardOutput=stream;p.standardError=FileHandle.nullDevice
        stream.fileHandleForReading.readabilityHandler = { [weak self] h in
            let d=h.availableData
            if d.isEmpty {h.readabilityHandler=nil;return}
            DispatchQueue.main.async {
                guard let self=self else{return}
                self.partial.append(d)
                while let idx=self.partial.firstIndex(of:10){
                    self.emit(self.partial.prefix(upTo:idx))
                    self.partial.removeSubrange(...idx)
                }
            }
        }
        p.terminationHandler={ [weak self] _ in
            DispatchQueue.main.async{ self?.deliver(["type":"error","message":"服务已退出，请重新打开 cocami。"]) }
        }
        do {try p.run();worker=p;return true} catch {
            deliver(["type":"error","message":error.localizedDescription]);return false
        }
    }
    func post(_ obj:[String:Any]){
        guard start(),var d=try? JSONSerialization.data(withJSONObject:obj) else{return}
        d.append(10)
        do {try input.fileHandleForWriting.write(contentsOf:d)} catch {deliver(["type":"error","message":error.localizedDescription])}
    }
    func userContentController(_ controller:WKUserContentController,didReceive message:WKScriptMessage){
        guard message.frameInfo.isMainFrame,let v=message.body as? [String:Any],let action=v["action"] as? String else{return}
        switch action{
        case "files":
            let panel=NSOpenPanel()
            panel.canChooseDirectories=false;panel.canChooseFiles=true;panel.allowsMultipleSelection=true
            panel.prompt="引用文件"
            panel.beginSheetModal(for:window){ r in
                if r == .OK {self.deliver(["type":"files","paths":panel.urls.map{$0.path}])}
            }
        case "folder":
            let panel=NSOpenPanel();panel.canChooseDirectories=true;panel.canChooseFiles=false;panel.allowsMultipleSelection=true
            panel.prompt="添加项目"
            panel.beginSheetModal(for:window){ r in
                if r == .OK {for url in panel.urls {self.post(["action":"add","path":url.path])}}
            }
        case "show":
            if let p=v["path"] as? String,p.hasPrefix("/"),(try? URL(fileURLWithPath:p).resourceValues(forKeys:[.isDirectoryKey]).isDirectory)==true {
                NSWorkspace.shared.open(URL(fileURLWithPath:p,isDirectory:true))
            }
        case "openLink":
            guard let href=v["href"] as? String,let url=URL(string:href) else {return}
            if url.isFileURL && (url.host ?? "").isEmpty && url.path.hasPrefix("/") {
                if FileManager.default.fileExists(atPath:url.path) {
                    NSWorkspace.shared.activateFileViewerSelecting([url])
                } else {deliver(["type":"error","message":"本机找不到该文件"])}
            } else if ["http","https"].contains(url.scheme?.lowercased() ?? ""),url.host != nil {
                NSWorkspace.shared.open(url)
            }
        case "copy":
            if let text=v["text"] as? String {NSPasteboard.general.clearContents();NSPasteboard.general.setString(text,forType:.string)}
        case "running":busy=v["value"] as? Bool ?? false
        default:post(v)
        }
    }
    func allowExit()->Bool{
        if !busy{return true}
        let alert=NSAlert()
        alert.messageText="停止所有运行中的任务并退出？"
        alert.informativeText="已经保存的消息和文件会保留。"
        alert.addButton(withTitle:"继续运行");alert.addButton(withTitle:"停止并退出")
        if alert.runModal() == .alertSecondButtonReturn {busy=false;return true}
        return false
    }
    func windowShouldClose(_ sender:NSWindow)->Bool{allowExit()}
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool{true}
    func applicationShouldTerminate(_ sender:NSApplication)->NSApplication.TerminateReply{allowExit() ? .terminateNow : .terminateCancel}
    func applicationWillTerminate(_ notification:Notification){closing=true;try? input.fileHandleForWriting.close()}
}
if CommandLine.arguments.count==4 && CommandLine.arguments[1]=="--icon" {
    icon(CommandLine.arguments[2], CommandLine.arguments[3])
} else {
    let app=NSApplication.shared
    let delegate=Desk()
    app.setActivationPolicy(.regular)
    app.delegate=delegate
    app.run()
}
