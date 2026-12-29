package pet.mallow;

import android.app.PendingIntent;
import android.appwidget.*;
import android.content.*;
import android.os.Bundle;
import android.widget.RemoteViews;
import java.util.Calendar;
import org.json.JSONArray;

public class Widget extends AppWidgetProvider {
    // Widgets use the last user-approved area, never background location.
    public void onReceive(Context c,Intent intent){
        super.onReceive(c,intent);
        if(!AppWidgetManager.ACTION_APPWIDGET_UPDATE.equals(intent.getAction()))return;
        SharedPreferences prefs=c.getSharedPreferences("cat",Context.MODE_PRIVATE);
        String raw=prefs.getString("state","[]");
        try{
            JSONArray snapshot=new JSONArray(raw);
            org.json.JSONObject weather=snapshot.optJSONObject(12);
            if(weather==null||!"window".equals(snapshot.optString(10))||!snapshot.optBoolean(2)
                ||System.currentTimeMillis()-weather.optLong("time")<1750000)return;
            double lat=weather.getDouble("lat"),lon=weather.getDouble("lon");
            PendingResult pending=goAsync();
            new Thread(()->{
                try {
                    org.json.JSONObject current=Weather.now(lat,lon).getJSONObject("current");
                    if(!raw.equals(prefs.getString("state","")))return;
                    weather.put("kind",Weather.kind(current.getInt("weather_code")));
                    weather.put("night",current.getInt("is_day")==0);
                    weather.put("time",System.currentTimeMillis());
                    prefs.edit().putString("state",snapshot.toString()).apply();
                    refresh(c);
                }catch(Exception ignored){
                    // Retain a recent observation if the device is offline.
                }finally{pending.finish();}
            }).start();
        }catch(Exception ignored){}
    }
    public void onUpdate(Context c, AppWidgetManager manager, int[] ids) {
        for(int id:ids) update(c,manager,id,manager.getAppWidgetOptions(id));
    }
    public void onAppWidgetOptionsChanged(Context c,AppWidgetManager manager,int id,Bundle options){
        update(c,manager,id,options);
    }
    static void refresh(Context c) {
        AppWidgetManager m=AppWidgetManager.getInstance(c);
        new Widget().onUpdate(c,m,m.getAppWidgetIds(new ComponentName(c,Widget.class)));
    }
    private static void update(Context c,AppWidgetManager manager,int id,Bundle opts){
        SharedPreferences prefs=c.getSharedPreferences("cat",Context.MODE_PRIVATE);
        JSONArray state;
        try { state=new JSONArray(prefs.getString("state","[]")); }
        catch(Exception e){ state=new JSONArray(); }
        long now=System.currentTimeMillis();
        String action=now-prefs.getLong("saved",0)<1800000?state.optString(4):"";
        PendingIntent visit=PendingIntent.getActivity(c,0,new Intent(c,Home.class)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP).putExtra("visit",true),
            PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        int w=opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,250);
        int h=opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT,320);
        int lw=opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH,w);
        int lh=opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,h);
        manager.updateAppWidget(id,new RemoteViews(
            render(c,state,now,action,visit,lw,lh),render(c,state,now,action,visit,w,h)));
    }
    private static RemoteViews render(Context c,JSONArray state,long now,String action,PendingIntent visit,int w,int h){
        w=Math.max(1,w);h=Math.max(1,h);
        // Leave a small consistent strip of wallpaper below the paws.
        int inset=Math.min(52,Math.round(h*.065f));h-=inset;
        Route route=new Route(now/1800000,Calendar.getInstance().get(Calendar.HOUR_OF_DAY),
            state.optDouble(3,.5),state.optDouble(6,.5),action,w,h,state.optInt(1,100),
            state.optString(7,"auto"),state.optString(8),state.optString(9),state.optString(10),state.optDouble(11,.5),state.optDouble(14,1),state.optDouble(15,0));
        String pkg=c.getPackageName();
        double pace=state.optDouble(13,1);
        boolean quiet=state.optInt(5,30)==15;
        int layout=route.resting?R.layout.resting:quiet?
            (pace<1?R.layout.quiet_slow:pace>1?R.layout.quiet_fast:R.layout.quiet):
            (pace<1?R.layout.active_slow:pace>1?R.layout.active_fast:R.layout.active);
        RemoteViews root=new RemoteViews(pkg,layout);
        root.setOnClickPendingIntent(R.id.frames,visit);
        root.removeAllViews(R.id.frames);
        if(!state.optBoolean(2,true))return root;
        double density=c.getResources().getDisplayMetrics().density;
        String backdrop="prop_"+route.item+0;
        org.json.JSONObject weather=state.optJSONObject(12);
        if(route.item.equals("window")&&weather!=null&&System.currentTimeMillis()-weather.optLong("time")<10800000){
            String kind=weather.optString("kind","neutral");
            if(!kind.equals("neutral"))backdrop="sky_"+kind+(weather.optBoolean("night")?"_night":"_day");
        }
        int j=0;
        for(Route.Frame f:route.frames){
            RemoteViews child=new RemoteViews(pkg,R.layout.pose);
            layer(c,child,R.id.scene,"cat"+state.optInt(0,0)+f.sprite,f.x,f.y,w,h,route.width,density,inset);
            if(!route.item.isEmpty()){
                String base="prop_"+route.item;
                layer(c,child,R.id.behind,backdrop,route.baseX,route.baseY,w,h,route.width,density,inset);
                if(java.util.Arrays.asList("box","bag","bed","tunnel").contains(route.item))
                    layer(c,child,R.id.rim,base+1,route.baseX,route.baseY,w,h,route.width,density,inset);
            }
            double u=(double)j/route.frames.size();
            double seconds=route.frames.size()*(route.resting?1.35:(quiet?.34:.18)/pace);
            double length=route.visitor.equals("leaf")?Math.min(.6,5/seconds):route.visitor.equals("butterfly")?.76:.5;
            if(route.visitor.equals("mouse")){
                // Lead the outbound run on the floor and disappear before the jump.
                if(u<.5 && f.y==1 && f.sprite.contains("_run")){
                    double sign=f.sprite.startsWith("r")?1:-1;
                    double lead=route.width*(.37+.03*Math.sin(j));
                    double mouse=Route.bound(((w-route.width)*f.x+.26*route.width+sign*lead)/Math.max(1,w-.48*route.width));
                    layer(c,child,R.id.visitor,"prop_mouse"+(j%4),mouse,1,w,h,route.width*.48,density,inset);
                }
            }else if(!route.visitor.isEmpty()&&u>.12&&u<.12+length){
                String kind=route.visitor;
                double x=(u-.12)/length, y=.4+.13*Math.sin(10*x);
                if(kind.equals("bubble"))y=1-x;
                if(kind.equals("leaf")||kind.equals("feather")||kind.equals("season"))y=x;
                if(kind.equals("butterfly")){
                    y=.42-.16*Math.cos(x*10)+.035*Math.sin(x*23);
                    x=.5-.42*Math.cos(2*Math.PI*x);
                }
                if(kind.equals("yarn")||kind.equals("ladybug")||kind.equals("mouse")||kind.equals("cup")){
                    y=1;
                    if(!route.item.isEmpty())x=route.baseX>.5?x*.24:1-x*.24;
                }
                if(kind.equals("leaf"))x=.5+.21*Math.sin(12*x);

                if(kind.equals("cup"))x=.38;
                layer(c,child,R.id.visitor,"prop_"+kind+(j%4),x,y,w,h,route.width*.48,density,inset);
            }
            root.addView(R.id.frames,child);
            j++;
        }
        return root;
    }
    private static void layer(Context c,RemoteViews view,int id,String resource,
            double x,double y,int w,int h,double width,double density,int inset){
        double dx=(w-width)*density,dy=(h-width*.75)*density;
        view.setImageViewResource(id,c.getResources().getIdentifier(resource,"drawable",c.getPackageName()));
        view.setViewPadding(id,(int)(dx*x),(int)(dy*y),(int)(dx*(1-x)),(int)(dy*(1-y)+inset*density));
    }
}
