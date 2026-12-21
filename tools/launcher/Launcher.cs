// Age of Nukes | portable x64 launcher. See tools/launcher/README.md.
using System;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Drawing;
using System.Windows.Forms;
using System.Threading;
using System.Threading.Tasks;
using System.Net;
using System.Diagnostics;
using System.Runtime.Serialization.Json;

namespace AgeOfNukes {
public class Asset {
    public long id, size;
    public string name, digest;
}
public class Release {
    public string tag_name, body;
    public Asset[] assets;
    public bool draft, prerelease;
    public Asset Payload() {
        var a = (assets ?? new Asset[0]).SingleOrDefault(x => x.name=="Age-of-Nukes-Update.zip");
        if (draft || prerelease || !Install.IsTag(tag_name) || a == null || a.id<1 ||
            a.size<1 || a.size>512L*1024*1024 || !Regex.IsMatch(a.digest??"",@"\Asha256:[0-9a-f]{64}\z"))
            throw new InvalidDataException("Release metadata is incomplete.");
        return a;
    }
}

class Source {
    const string Root = "https://api.github.com/repos/AndrewRhein/Age-of-Nukes/";
    readonly string key;
    public Source(string token) {key=token;}
    public static bool TrustedRedirect(Uri u) {
        return u!=null && u.IsAbsoluteUri && u.Scheme=="https" && u.IsDefaultPort && u.UserInfo=="" &&
           (u.Host=="release-assets.githubusercontent.com" || u.Host=="objects.githubusercontent.com");
    }
    HttpWebResponse Get(string endpoint,bool binary) {
        Uri uri=new Uri(Root+endpoint);
        for(int hop=0; hop<4; ++hop) {
            var req=(HttpWebRequest)WebRequest.Create(uri);
            req.AllowAutoRedirect=false;
            req.UserAgent="Age-of-Nukes-PC/1";
            req.Accept=binary?"application/octet-stream":"application/vnd.github+json";
            req.Timeout=hop==0?9000:18000;
            req.ReadWriteTimeout=20000;
            if (hop==0) {
                req.Headers["Authorization"]="Bearer "+key;
                req.Headers["X-GitHub-Api-Version"]="2022-11-28";
            }
            var r=(HttpWebResponse)req.GetResponse();
            if (r.StatusCode==HttpStatusCode.OK) return r;
            using(r) {
                Uri next;
                if(!binary || (int)r.StatusCode/100!=3 ||
                   !Uri.TryCreate(r.Headers["Location"],UriKind.Absolute,out next) || !TrustedRedirect(next))
                    throw new InvalidDataException("Unexpected redirect.");
                uri=next;
            }
        }
        throw new InvalidDataException("Too many redirects.");
    }
    public void Validate() { using(var response=Get("commits/main",false)) {} }
    public Release Latest() {
        try {
            using(var r=Get("releases/latest",false))
            using(var s=r.GetResponseStream()) return (Release)new DataContractJsonSerializer(typeof(Release)).ReadObject(s);
        } catch(WebException e) {
            var r=e.Response as HttpWebResponse;
            if(r==null || (int)r.StatusCode!=404) throw;
            r.Close();
            Validate();
            return null;
        }
    }
    public static void Verify(Stream input, Asset a, string output, Action<int> progress) {
        using(var hash=SHA256.Create())
        using(var f=new FileStream(output,FileMode.CreateNew,FileAccess.Write)) {
            var buffer=new byte[131072];
            long total=0;
            int read, previous=-1;
            while ((read=input.Read(buffer,0,buffer.Length))>0) {
                total+=read;
                if(total>a.size)throw new InvalidDataException("Oversize download.");
                hash.TransformBlock(buffer,0,read,buffer,0);
                f.Write(buffer,0,read);
                int percent=(int)(total*100/a.size);
                if(previous!=percent)progress(previous=percent);
            }
            hash.TransformFinalBlock(new byte[0],0,0);
            string digest="sha256:"+BitConverter.ToString(hash.Hash).Replace("-","").ToLowerInvariant();
            if(total!=a.size || digest!=a.digest)throw new InvalidDataException("Update failed verification.");
        }
    }
    public void Download(Asset a,string path,Action<int> progress) {
        using(var r=Get("releases/assets/"+a.id,true))
        using(var input=r.GetResponseStream()) Verify(input,a,path,progress);
    }
}

class Install {
    // Explicit arrays bind to String.Split(char[]) on Windows .NET Framework.
    // Some Mono profiles bind a single char to a newer, incompatible overload.
    static readonly char[] VersionSeparator={'-'}, HistorySeparator={'\n'};
    public const string Seed="base-field-15", Exe="Age of Nukes.exe", Pack="Age of Nukes.pck";
    static readonly string[] runtime={Exe,"engine/node.exe","engine/LICENSE","Godot-COPYRIGHT.txt",
        "Godot-LICENSE.txt","Sans-License.txt","Serif-License.txt","Readme.txt"};
    static readonly string[] required={Pack,"ROSTER.md","engine/bridge.mjs","engine/sim.mjs",
        "engine/formations.mjs","engine/roster.mjs"};
    public readonly string root;
    public Install(string path) {root=path; Directory.CreateDirectory(root);}
    public string FileAt(string name){return Path.Combine(root,name);}
    public static bool IsTag(string name) {return Regex.IsMatch(name??"",@"\Apc-[1-9][0-9]{0,8}-[1-9][0-9]{0,8}\z");}
    public static long Rank(string tag) {
        if(!IsTag(tag)) return 0;
        var parts=tag.Split(VersionSeparator);
        return long.Parse(parts[1])*1000000000L+long.Parse(parts[2]);
    }
    public string Read(string name) {return File.Exists(FileAt(name))?File.ReadAllText(FileAt(name)).Trim():"";}
    public void Write(string name,byte[] bytes) {
        string path=FileAt(name),tmp=FileAt(Guid.NewGuid().ToString("N")+".tmp");
        try{
            File.WriteAllBytes(tmp,bytes);
            if(File.Exists(path))File.Replace(tmp,path,null);
            else File.Move(tmp,path);
        } finally {File.Delete(tmp);}
    }
    public void Write(string name,string value){Write(name,Encoding.UTF8.GetBytes(value));}
    public bool Ready(string tag) {
        return (IsTag(tag)||tag==Seed) && required.Concat(runtime).All(n=>File.Exists(Path.Combine(FileAt(tag),n)));
    }
    public string Active() {
        foreach(var tag in Read("current.txt").Split(HistorySeparator).Concat(new[]{Seed}))
            if(Ready(tag.Trim()))return tag.Trim();
        return Seed;
    }
    public void Clean() {
        var keep=new HashSet<string>(Read("current.txt").Split(HistorySeparator));
        foreach(string dir in Directory.GetDirectories(root)){
            var name=Path.GetFileName(dir);
            if((IsTag(name)&&!keep.Contains(name)) || Regex.IsMatch(name,@"\Astage-[0-9a-f]{32}\z"))
                try { Directory.Delete(dir,true); } catch(IOException){} catch(UnauthorizedAccessException){}
        }
    }
    // Only verified game data and match scripts can enter an update. Executables
    // are always copied from the bundled Windows runtime.
    public static void Unpack(Stream stream,string stage,bool seed,Action<int> progress) {
        using(var zip=new ZipArchive(stream,ZipArchiveMode.Read,true)){
            var used=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            long bytes=0;
            foreach(var e in zip.Entries){
                string n=e.FullName;
                if(seed && n.StartsWith("Age of Nukes/",StringComparison.Ordinal))n=n.Substring(13);
                if(!used.Add(n) || used.Count>512 || (bytes+=e.Length)>1073741824L ||
                   !(n==Pack || n=="ROSTER.md" || (seed && runtime.Contains(n)) ||
                     Regex.IsMatch(n,@"\Aengine/[a-zA-Z0-9_-]+\.mjs\z")))
                    throw new InvalidDataException("Unexpected package entry.");
                string to=Path.Combine(stage,n);
                Directory.CreateDirectory(Path.GetDirectoryName(to));
                using(var src=e.Open())using(var dest=new FileStream(to,FileMode.CreateNew,FileAccess.Write))src.CopyTo(dest);
                if(new FileInfo(to).Length!=e.Length || e.Length==0)throw new InvalidDataException("Incomplete file.");
                progress(used.Count*100/zip.Entries.Count);
            }
            if(!required.All(used.Contains) || (seed&&!runtime.All(used.Contains)))throw new InvalidDataException("Missing game files.");
        }
    }
    public void Stage(string tag,Stream zip,string notes,Action<int> progress){
        bool seed=tag==Seed;
        if(!seed&&!IsTag(tag))throw new InvalidDataException();
        string stage=FileAt("stage-"+Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(stage);
        try {
            Unpack(zip,stage,seed,progress);
            if(!seed)foreach(string n in runtime)
                File.Copy(Path.Combine(FileAt(Seed),n),Path.Combine(stage,n));
            File.WriteAllText(Path.Combine(stage,"version.txt"),tag);
            File.WriteAllText(Path.Combine(stage,"notes.txt"),notes??"");
            if(Directory.Exists(FileAt(tag))) {
                if(Ready(tag)&&tag==Active())throw new InvalidOperationException("Build is in use.");
                Directory.Delete(FileAt(tag),true);
            }
            Directory.Move(stage,FileAt(tag));
        } finally {if(Directory.Exists(stage))Directory.Delete(stage,true);}
    }
    public void EnsureSeed(Action<int> progress) {
        if(Ready(Seed))return;
        using(var input=Assembly.GetExecutingAssembly().GetManifestResourceStream("game.zip"))
            Stage(Seed,input,"15-slot production queues, shared vehicles and buildings, animated Marines and gun mounts.",progress);
    }
    public bool Promote(string candidate,Func<string,bool> launch){
        string before=Active();
        if(!IsTag(candidate)||Rank(candidate)<=Rank(before)||!Ready(candidate))return false;
        bool ok=false;
        try {ok=launch(candidate);}
        finally {if(!ok)Write("rejected.txt",candidate);}
        if(ok) {Write("current.txt",candidate+"\n"+before);File.Delete(FileAt("rejected.txt"));}
        return ok;
    }
    public bool Start(string tag,bool test) {
        if(!Ready(tag))throw new IOException("Missing game files.");
        string folder=FileAt(tag),id=Guid.NewGuid().ToString("N");
        string flag=Path.Combine(folder,"ready-"+id);
        var info=new ProcessStartInfo(Path.Combine(folder,Exe),test?"-- --ready="+id:""){
            WorkingDirectory=folder,UseShellExecute=false};
        using(var game=Process.Start(info)){
            if(!test)return true;
            for(int i=0;i<450;i++){
                if(game.WaitForExit(100))return false;
                if(File.Exists(flag)){
                    try {File.Delete(flag);}catch(IOException){}
                    return !game.WaitForExit(900);
                }
            }
            if(!game.HasExited){game.CloseMainWindow(); if(!game.WaitForExit(2000))game.Kill();}
            return false;
        }
    }
}

class Window : Form {
    readonly Install app;
    readonly Label title=new Label(), status=new Label(), info=new Label(), version=new Label();
    readonly TextBox notes=new TextBox(), access=new TextBox();
    readonly ProgressBar bar=new ProgressBar();
    readonly Button play=new Button(), connect=new Button(), forget=new Button(), link=new Button();
    static readonly Color gold=Color.FromArgb(238,196,118), light=Color.FromArgb(214,228,232);
    bool running,editing,launching;
    volatile bool skip;
    const string Secret="github.bin";
    const string RequestLink="https://github.com/settings/personal-access-tokens/new?name=Age+of+Nukes+Updates&target_name=AndrewRhein&contents=read";
    void Add(Control c,string text,int x,int y,int w,int h,float size,Color color,bool strong=false){
        c.Text=text;c.SetBounds(x,y,w,h);
        c.Font=new Font("Segoe UI",size,strong?FontStyle.Bold:FontStyle.Regular);
        c.ForeColor=color;c.BackColor=BackColor;
        if(c is Button){
            var b=(Button)c;b.FlatStyle=FlatStyle.Flat;b.FlatAppearance.BorderColor=Color.FromArgb(71,97,106);
            b.Cursor=Cursors.Hand;b.BackColor=Color.FromArgb(29,52,64);b.UseVisualStyleBackColor=false;
        }
        Controls.Add(c);
    }
    public Window(Install install){
        app=install;
        Text="Age of Nukes  •  Launcher";
        StartPosition=FormStartPosition.CenterScreen;
        FormBorderStyle=FormBorderStyle.FixedSingle;MaximizeBox=false;
        BackColor=Color.FromArgb(12,27,37);
        ClientSize=new Size(570,386);
        Add(title,"AGE OF NUKES",26,20,318,46,23,gold,true);
        Add(version,"",348,33,195,28,10,light);
        version.TextAlign=ContentAlignment.TopRight;
        Add(status,"Preparing your game",28,84,515,32,14,Color.White,true);
        Add(bar,"",30,123,510,8,9,light);
        Add(info,"",28,149,515,28,10,gold,true);
        notes.Multiline=true;notes.ReadOnly=true;notes.BorderStyle=BorderStyle.None;
        notes.ScrollBars=ScrollBars.Vertical;notes.TabStop=false;
        Add(notes,"",30,180,510,109,10,light);
        Add(access,"",30,249,510,27,11,Color.White);
        access.UseSystemPasswordChar=true;access.MaxLength=255;access.BackColor=Color.FromArgb(31,55,66);
        Add(link,"Open GitHub",30,196,174,37,10,light);
        Add(connect,"Connect GitHub",30,315,175,44,10,light);
        Add(forget,"Disconnect",215,315,135,44,10,light);
        Add(play,"Play offline",360,315,180,44,11,BackColor,true);
        play.BackColor=gold;play.FlatAppearance.BorderSize=0;
        link.Click+=delegate {try{Process.Start(new ProcessStartInfo(RequestLink){UseShellExecute=true});}catch{MessageBox.Show("Open GitHub Settings, then Developer settings and Fine-grained tokens.");}};
        connect.Click+=delegate {if(!running){editing=!editing;Present();}};
        forget.Click+=delegate {
            if(!running && MessageBox.Show("Remove this PC's saved access to game updates?","Disconnect",MessageBoxButtons.YesNo)==DialogResult.Yes){
                File.Delete(app.FileAt(Secret));Present();
            }
        };
        play.Click+=async delegate{
            if(running){skip=true;play.Enabled=false;return;}
            if(editing){
                string key=access.Text.Trim();access.Clear();
                if(!Regex.IsMatch(key,@"\Agithub_pat_[A-Za-z0-9_]{12,220}\z")){status.Text="Use a fine-grained GitHub token";return;}
                await Run(key,false);
            }else await Run(null,true);
        };
        FormClosing+=delegate(object sender,FormClosingEventArgs e){if(launching)e.Cancel=true;};
        Present();
        Shown+=async delegate{
            if(File.Exists(app.FileAt(Secret)) && (ModifierKeys&Keys.Shift)==0)await Run(null,false);
        };
    }
    void Present(){
        version.Text="PC   /   "+app.Active();
        link.Visible=access.Visible=editing;
        notes.Visible=!editing;
        forget.Visible=!editing&&File.Exists(app.FileAt(Secret));
        play.Enabled=connect.Enabled=true;
        play.Text=editing?"Save and play":"Play offline";
        connect.Text=editing?"Back":forget.Visible?"Change access":"Connect GitHub";
        if(editing){
            status.Text="Enable private updates";
            info.Text="Only select Age-of-Nukes. Set Contents to Read-only.";
            access.Clear();access.Focus();
            bar.Visible=false;
            var caption=Controls.Find("hint",false).FirstOrDefault();
            if(caption==null){
                var text=new Label();text.Name="hint";
                Add(text,"Paste the token below. Windows encrypts it for this account.",30,121,515,25,10,light);
            }else caption.Visible=true;
        }else{
            access.Clear();
            foreach(Control c in Controls.Find("hint",false))c.Visible=false;
            bar.Visible=true;
            status.Text="Ready to play";
            info.Text=forget.Visible?"AUTOMATIC UPDATES ON":"OPTIONAL PRIVATE UPDATES";
            notes.Text=forget.Visible?app.Read(Path.Combine(app.Active(),"notes.txt")):
                "Connect GitHub once to install new builds when you launch. You need read access to AndrewRhein/Age-of-Nukes.\r\n\r\nThe bundled game is available offline.";
        }
    }
    async Task Run(string supplied,bool offline){
        if(running)return;
        running=true;skip=false;editing=false;Present();
        connect.Enabled=false;forget.Visible=false;
        play.Enabled=!offline;play.Text=offline?"Starting…":"Skip update";
        info.Text="LOCAL GAME";status.Text="Preparing game files";
        var meter=new Progress<int>(p=>{bar.Value=Math.Max(0,Math.Min(100,p));});
        Action<int> report=p=>((IProgress<int>)meter).Report(p);
        string candidate=null;
        try{
            await Task.Run(()=>{app.Clean();app.EnsureSeed(report);});
            var current=app.Active();version.Text="PC   /   "+current;
            notes.Text=app.Read(Path.Combine(current,"notes.txt"));
            if(!offline&&!skip){
                status.Text="Checking for updates";
                info.Text="GITHUB   /   PRIVATE RELEASES";
                try {
                    string key=supplied??Encoding.UTF8.GetString(ProtectedData.Unprotect(
                        File.ReadAllBytes(app.FileAt(Secret)),null,DataProtectionScope.CurrentUser));
                    var github=new Source(key);
                    if(supplied!=null){
                        await Task.Run(()=>github.Validate());
                        app.Write(Secret,ProtectedData.Protect(Encoding.UTF8.GetBytes(key),null,DataProtectionScope.CurrentUser));
                        supplied=null;
                    }
                    Release r=skip?null:await Task.Run(()=>github.Latest());
                    if(!skip&&r!=null&&Install.Rank(r.tag_name)>Install.Rank(current)&&r.tag_name!=app.Read("rejected.txt")){
                        var asset=r.Payload();
                        string path=app.FileAt("update.tmp");
                        status.Text="Downloading "+r.tag_name+"   ·   "+(asset.size/1048576.0).ToString("0.0")+" MB";
                        info.Text="PATCH NOTES";
                        notes.Text=(r.body??"").Replace("\r","").Replace("\n","\r\n");
                        try{
                            File.Delete(path);
                            await Task.Run(()=>github.Download(asset,path,p=>{
                                if(skip)throw new OperationCanceledException();
                                report(p);
                            }));
                            if(!skip){
                                status.Text="Installing verified files";
                                await Task.Run(()=>{using(var s=File.OpenRead(path))app.Stage(r.tag_name,s,r.body,report);});
                                if(!skip)candidate=r.tag_name;
                            }
                        }finally{File.Delete(path);}
                    } else if(!skip) {
                        status.Text=r==null?"Waiting for the first published build":r.tag_name==app.Read("rejected.txt")?"Keeping the last working version":"Your game is up to date";
                        await Task.Delay(900);
                    }
                }catch(Exception e){
                    if(supplied!=null&&!skip){
                        editing=true;Present();status.Text="Check GitHub access and connection";return;
                    }
                    if(!skip){
                        status.Text="Update unavailable. Playing installed version.";
                        info.Text="OFFLINE   /   HOLD SHIFT ON LAUNCH FOR SETTINGS";
                        notes.Text=e is InvalidDataException?"The update did not pass validation. Your installed game is unchanged.":"Check your connection or renew GitHub access in the launcher.";
                        await Task.Delay(2100);
                    }
                }
            }
            launching=true;
            play.Enabled=false;play.Text="Starting…";bar.Value=100;
            bool started=false;
            if(candidate!=null&&!skip){
                version.Text="PC   /   "+candidate;
                status.Text="Testing the new game startup";
                started=await Task.Run(()=>app.Promote(candidate,t=>{
                    try{return app.Start(t,true);}catch{return false;}
                }));
                if(!started){status.Text="Startup failed. Restoring "+current;await Task.Delay(1600);}
            }
            if(!started){status.Text="Launching "+current;app.Start(current,false);}
            launching=false;
            Close();
        }catch(Exception ex){
            launching=false;Present();
            status.Text="Could not start the game";
            info.Text="CHECK DISK SPACE AND FOLDER ACCESS";
            notes.Text=ex.Message;
        }finally{running=false;}
    }
}
static class Program {
    [STAThread]
    static void Main(){
        bool first;
        using(var mutex=new Mutex(true,@"Local\AgeOfNukesUpdater1",out first)){
            if(!first)return;
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
            try{
                var root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"AgeOfNukes");
                Application.Run(new Window(new Install(root)));
            }catch(Exception e){MessageBox.Show(e.Message,"Age of Nukes");}
        }
    }
}
}
