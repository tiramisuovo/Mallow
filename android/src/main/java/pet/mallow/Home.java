package pet.mallow;
import android.app.*;
import android.content.*;
import android.os.*;
import android.webkit.*;
import android.widget.Toast;

import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

public class Home extends Activity {
    WebView web;
    String pending;
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(android.graphics.Color.TRANSPARENT);
        if(Build.VERSION.SDK_INT>=29){
            getWindow().setNavigationBarContrastEnforced(false);
            getWindow().setStatusBarContrastEnforced(false);
        }
        setContentView(web);
        if(Build.VERSION.SDK_INT>=30)web.setOnApplyWindowInsetsListener((v,insets)->{
            android.graphics.Insets i=insets.getInsets(WindowInsetsCompatType());
            v.setPadding(i.left,i.top,i.right,i.bottom);
            return insets;
        });
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest request){return true;}
        });
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.addJavascriptInterface(new Files(),"Android");
        web.loadUrl("file:///android_asset/index.html");
    }
    int WindowInsetsCompatType(){return android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout();}
    private int requestId;
    private static final String COARSE=android.Manifest.permission.ACCESS_COARSE_LOCATION;
    private void reply(int id,JSONObject payload){
        runOnUiThread(()->{
            if(!isDestroyed())web.evaluateJavascript("window.weatherReply?.("+id+","+payload+")",null);
        });
    }
    public void onRequestPermissionsResult(int code,String[] names,int[] results){
        super.onRequestPermissionsResult(code,names,results);
        if(code==73){
            if(results.length>0&&results[0]==0)locate(requestId);
            else reply(requestId,null);
        }
    }
    private void locate(int id){
        try {
            if(checkSelfPermission(COARSE)!=0){
                requestId=id;
                requestPermissions(new String[]{COARSE},73);return;
            }
            android.location.LocationManager manager=getSystemService(android.location.LocationManager.class);
            String provider=android.location.LocationManager.NETWORK_PROVIDER;
            android.location.LocationListener listener=new android.location.LocationListener(){
                boolean done;
                public void onLocationChanged(android.location.Location point){
                    if(done)return;
                    done=true;
                    try{
                        manager.removeUpdates(this);
                        if(point==null)throw new IllegalStateException();
                        reply(id,new JSONObject().put("latitude",Math.round(point.getLatitude()*10)/10.)
                            .put("longitude",Math.round(point.getLongitude()*10)/10.));
                    }catch(Exception ex){reply(id,null);}
                }
                public void onProviderDisabled(String name){onLocationChanged((android.location.Location)null);}
                public void onProviderEnabled(String name){}
                public void onStatusChanged(String name,int status,Bundle extras){}
            };
            android.location.Location last=manager.getLastKnownLocation(provider);
            if(last!=null && Math.abs(System.currentTimeMillis()-last.getTime())<600000){
                listener.onLocationChanged(last);return;
            }
            manager.requestSingleUpdate(provider,listener,Looper.getMainLooper());
            new Handler(Looper.getMainLooper()).postDelayed(()->listener.onLocationChanged((android.location.Location)null),11000);
        }catch(Exception ex){reply(id,null);}
    }
    public class Files {
        @JavascriptInterface public void forgetWeather(){
            SharedPreferences prefs=getSharedPreferences("cat",MODE_PRIVATE);
            try {
                org.json.JSONArray snapshot=new org.json.JSONArray(prefs.getString("state","[]"));
                if (!snapshot.isNull(12)) {
                    snapshot.put(12,JSONObject.NULL);
                    prefs.edit().putString("state",snapshot.toString()).apply();
                    Widget.refresh(Home.this);
                }
            } catch (org.json.JSONException ignored) {}
        }
        @JavascriptInterface public void weather(int id,String op,String json){
            if("locate".equals(op)){runOnUiThread(()->locate(id));return;}
            new Thread(()->{
                try{
                    if("search".equals(op))reply(id,Weather.search(new org.json.JSONArray("["+json+"]").getString(0)));
                    else if("current".equals(op)){
                        JSONObject p=new JSONObject(json);
                        reply(id,Weather.now(p.getDouble("lat"),p.getDouble("lon")));
                    }else reply(id,null);
                }catch(Exception e){reply(id,null);}
            }).start();
        }

        @JavascriptInterface public boolean called(){return getIntent().getBooleanExtra("visit",false);}
        @JavascriptInterface public void write(String json){
            runOnUiThread(()->{
                pending=json;
                startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json")
                    .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,"Mallow.json"),1);
            });
        }
        @JavascriptInterface public void read(){
            runOnUiThread(()->startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),2));
        }
    }
    protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(result!=RESULT_OK||data==null)return;
        try{
            if(request==1&&pending!=null){
                try(OutputStream out=getContentResolver().openOutputStream(data.getData(),"wt")){
                    out.write(pending.getBytes(StandardCharsets.UTF_8));
                }
                pending=null;
            }else if(request==2){
                try(InputStream in=getContentResolver().openInputStream(data.getData())){
                    ByteArrayOutputStream out=new ByteArrayOutputStream();
                    byte[] buf=new byte[4096];int n;
                    while((n=in.read(buf))!=-1){
                        if(out.size()+n>262144)throw new IOException();
                        out.write(buf,0,n);
                    }
                    web.evaluateJavascript("window.importCat("+JSONObject.quote(out.toString("UTF-8"))+")",null);
                }
            }
        }catch(Exception ex){Toast.makeText(this,"Could not open the cat file",Toast.LENGTH_SHORT).show();}
    }
    protected void onPause(){
        web.evaluateJavascript("window.widgetState && widgetState()",value->{
            if(value==null||!value.startsWith("["))return;
            getSharedPreferences("cat",MODE_PRIVATE).edit().putString("state",value)
                .putLong("saved",System.currentTimeMillis()).apply();
            Widget.refresh(this);
        });
        web.onPause();
        super.onPause();
    }
    protected void onResume(){super.onResume();web.onResume();}
}
