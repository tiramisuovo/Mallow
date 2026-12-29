package pet.mallow;

import java.io.*;
import java.net.*;
import java.util.Locale;
import org.json.JSONObject;

final class Weather {
    static JSONObject now(double lat, double lon) throws Exception {
        if(!Double.isFinite(lat)||!Double.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)
            throw new IllegalArgumentException();
        return get(String.format(Locale.US,
            "https://api.open-meteo.com/v1/forecast?latitude=%.1f&longitude=%.1f&current=weather_code,is_day,temperature_2m",lat,lon));
    }
    static JSONObject search(String place) throws Exception {
        if(place.length()>70)throw new IllegalArgumentException();
        return get("https://geocoding-api.open-meteo.com/v1/search?name="+URLEncoder.encode(place,"UTF-8")+"&count=5");
    }
    private static JSONObject get(String url) throws Exception {
        HttpURLConnection conn=(HttpURLConnection)new URL(url).openConnection();
        conn.setInstanceFollowRedirects(false);
        conn.setConnectTimeout(3000);conn.setReadTimeout(3500);
        try {
            if(conn.getResponseCode()!=200)throw new IOException();
            try(InputStream in=conn.getInputStream()){
                ByteArrayOutputStream out=new ByteArrayOutputStream();
                byte[] buf=new byte[4096];int n;
                while((n=in.read(buf))!=-1){
                    if(out.size()+n>262144)throw new IOException();
                    out.write(buf,0,n);
                }
                return new JSONObject(out.toString("UTF-8"));
            }
        }finally{conn.disconnect();}
    }
    static String kind(int code){
        if(code==0)return "clear";
        if(code<=2)return "partly";
        if(code==3)return "cloud";
        if(code==45||code==48)return "fog";
        if(code>=95)return "storm";
        if((code>=71&&code<=77)||code==85||code==86)return "snow";
        return "rain";
    }
}
