using System;
using System.IO;
using System.Text;
using System.IO.Compression;
using System.Linq;
using System.Runtime.Serialization.Json;
using System.Security.Cryptography;
using AgeOfNukes;

class Tests {
    static void Check(bool value,string name){
        if(!value)throw new Exception(name);
        Console.WriteLine("PASS  "+name);
    }
    static void Reject(Action fn,string name){
        try {fn();} catch(InvalidDataException) { Check(true,name);return; }
        throw new Exception(name);
    }
    static string Hash(Stream s) {
        using(var hash=SHA256.Create())return "sha256:"+BitConverter.ToString(hash.ComputeHash(s)).Replace("-","").ToLowerInvariant();
    }
    static void Main(string[] args){
        string path=Path.Combine(Path.GetTempPath(),"Age of Nukes tests "+Guid.NewGuid().ToString("N"));
        try {
            var app=new Install(path);
            app.EnsureSeed(p=>{});
            Check(app.Ready(Install.Seed),"embedded game extraction");
            Check(app.Active()==Install.Seed,"offline start");
            Check(Install.Rank("pc-11-1")>Install.Rank("pc-9-23")&&!Install.IsTag("../bad"),"version policy");
            Check(!Source.TrustedRedirect(new Uri("https://release-assets.githubusercontent.com.attacker.test/")) &&
                 !Source.TrustedRedirect(new Uri("http://release-assets.githubusercontent.com/")) &&
                 Source.TrustedRedirect(new Uri("https://release-assets.githubusercontent.com/example")),"redirect policy");
            string zip=args[0],verified=app.FileAt("test.zip");
            string sum;
            using(var f=File.OpenRead(zip))sum=Hash(f);
            string json="{\"tag_name\":\"pc-10-1\",\"body\":\"New units\",\"assets\":[{\"name\":\"Age-of-Nukes-Update.zip\",\"size\":"+
                new FileInfo(zip).Length+",\"id\":7,\"digest\":\""+sum+"\"}]}";
            var release=(Release)new DataContractJsonSerializer(typeof(Release)).ReadObject(new MemoryStream(Encoding.UTF8.GetBytes(json)));
            var asset=release.Payload();
            Check(asset.digest==sum&&release.body=="New units","GitHub release metadata");
            var damaged=File.ReadAllBytes(zip);damaged[123]^=1;
            Reject(()=>Source.Verify(new MemoryStream(damaged),asset,app.FileAt("bad.zip"),p=>{}),"corrupted update refused");
            Reject(()=>Source.Verify(new MemoryStream(new byte[3]),asset,app.FileAt("cut.zip"),p=>{}),"interrupted update refused");
            foreach(string name in new[]{"../bad","engine/hack.exe","engine/../malicious.mjs","engine/node.exe"}){
                using(var z=new MemoryStream()){
                    using(var arc=new ZipArchive(z,ZipArchiveMode.Create,true))arc.CreateEntry(name).Open().Dispose();
                    z.Position=0;
                    Reject(()=>app.Stage("pc-7-1",z,"",p=>{}),"invalid path refused "+name);
                }
            }
            using(var f=File.OpenRead(zip))Source.Verify(f,asset,verified,p=>{});
            using(var f=File.OpenRead(verified))app.Stage("pc-10-1",f,"Update",p=>{});
            Check(app.Ready("pc-10-1")&&app.Active()==Install.Seed,"atomic staging");
            Check(!app.Promote("pc-10-1",t=>false)&&app.Active()==Install.Seed&&app.Read("rejected.txt")=="pc-10-1","failed startup rolls back");
            app.Clean();
            using(var f=File.OpenRead(verified))app.Stage("pc-11-1",f,"Update",p=>{});
            Check(app.Promote("pc-11-1",t=>true)&&app.Active()=="pc-11-1","healthy update promoted");
            using(var f=File.OpenRead(verified))app.Stage("pc-11-2",f,"Update",p=>{});
            Check(app.Promote("pc-11-2",t=>true)&&app.Active()=="pc-11-2","atomic replacement");
            app.Clean();
            File.Delete(Path.Combine(app.FileAt("pc-11-2"),Install.Pack));
            Check(app.Active()=="pc-11-1","missing files fall back to previous version");
        } finally { Directory.Delete(path,true); }
    }
}
