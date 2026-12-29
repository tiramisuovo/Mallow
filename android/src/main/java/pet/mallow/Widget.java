package pet.mallow;

import android.app.PendingIntent;
import android.appwidget.*;
import android.content.*;
import android.os.Bundle;
import android.widget.RemoteViews;
import java.util.Calendar;
import org.json.JSONArray;

public class Widget extends AppWidgetProvider {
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
        Route route=new Route(now/1800000,Calendar.getInstance().get(Calendar.HOUR_OF_DAY),
            state.optDouble(3,.5),state.optDouble(6,.5),action,w,h,state.optInt(1,100),
            state.optString(7,"auto"),state.optString(8),state.optString(9),state.optString(10),state.optDouble(11,.5));
        String pkg=c.getPackageName();
        int layout=route.resting?R.layout.resting:state.optInt(5,30)==15?R.layout.quiet:R.layout.active;
        RemoteViews root=new RemoteViews(pkg,layout);
        root.setOnClickPendingIntent(R.id.frames,visit);
        root.removeAllViews(R.id.frames);
        if(!state.optBoolean(2,true))return root;
        double density=c.getResources().getDisplayMetrics().density;
        int j=0;
        for(Route.Frame f:route.frames){
            RemoteViews child=new RemoteViews(pkg,R.layout.pose);
            layer(c,child,R.id.scene,"cat"+state.optInt(0,0)+f.sprite,f.x,f.y,w,h,route.width,density);
            if(!route.item.isEmpty()){
                String base="prop_"+route.item;
                layer(c,child,R.id.behind,base+0,route.baseX,route.baseY,w,h,route.width,density);
                if(java.util.Arrays.asList("box","bag","bed","tunnel").contains(route.item))
                    layer(c,child,R.id.rim,base+1,route.baseX,route.baseY,w,h,route.width,density);
            }
            double u=(double)j/route.frames.size();
            if(!route.visitor.isEmpty()&&u>.16&&u<.66){
                String kind=route.visitor;
                double x=(u-.16)*2, y=.4+.13*Math.sin(10*x);
                if(kind.equals("bubble"))y=1-x;
                if(kind.equals("leaf")||kind.equals("feather")||kind.equals("season"))y=x;
                if(kind.equals("butterfly")){
                    x=Route.bound(f.x+(f.sprite.startsWith("r")?.16:-.16)+.05*Math.sin(j*.8));
                    y=.39+.26*Math.sin(j*.29)+.05*Math.cos(j*.76);
                }
                if(kind.equals("yarn")||kind.equals("ladybug")||kind.equals("mouse")||kind.equals("cup")){
                    y=1;
                    if(!route.item.isEmpty())x=route.baseX>.5?x*.24:1-x*.24;
                }
                if(kind.equals("mouse"))x=Route.bound(x+.13*Math.sin(22*x));
                if(kind.equals("cup"))x=.38;
                layer(c,child,R.id.visitor,"prop_"+kind+(j%4),x,y,w,h,route.width*.48,density);
            }
            root.addView(R.id.frames,child);
            j++;
        }
        return root;
    }
    private static void layer(Context c,RemoteViews view,int id,String resource,
            double x,double y,int w,int h,double width,double density){
        double dx=(w-width)*density,dy=(h-width*.75)*density;
        view.setImageViewResource(id,c.getResources().getIdentifier(resource,"drawable",c.getPackageName()));
        view.setViewPadding(id,(int)(dx*x),(int)(dy*y),(int)(dx*(1-x)),(int)(dy*(1-y)));
    }
}
