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
        Route route=new Route(now/1800000,Calendar.getInstance().get(Calendar.HOUR_OF_DAY),
            state.optDouble(3,.5),state.optDouble(6,.5),action);
        PendingIntent visit=PendingIntent.getActivity(c,0,new Intent(c,Home.class)
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP).putExtra("visit",true),
            PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        int w=opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,250);
        int h=opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT,320);
        int lw=opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH,w);
        int lh=opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,h);
        manager.updateAppWidget(id,new RemoteViews(
            render(c,state,route,visit,lw,lh),render(c,state,route,visit,w,h)));
    }
    private static RemoteViews render(Context c,JSONArray state,Route route,PendingIntent visit,int w,int h){
        String pkg=c.getPackageName();
        int layout=route.resting?R.layout.resting:state.optInt(5,30)==15?R.layout.quiet:R.layout.active;
        RemoteViews root=new RemoteViews(pkg,layout);
        root.setOnClickPendingIntent(R.id.frames,visit);
        root.removeAllViews(R.id.frames);
        if(!state.optBoolean(2,true))return root;
        double width=Math.min(Math.min(w,h*4./3),1.48*state.optInt(1,100));
        double density=c.getResources().getDisplayMetrics().density;
        double dx=(w-width)*density,dy=(h-width*.75)*density;
        for(Route.Frame f:route.frames){
            RemoteViews child=new RemoteViews(pkg,R.layout.widget);
            String name="cat"+state.optInt(0,0)+f.sprite;
            int resource=c.getResources().getIdentifier(name,"drawable",pkg);
            child.setImageViewResource(R.id.scene,resource);
            child.setViewPadding(R.id.scene,(int)(dx*f.x),(int)(dy*f.y),
                (int)(dx*(1-f.x)),(int)(dy*(1-f.y)));
            root.addView(R.id.frames,child);
        }
        return root;
    }
}
