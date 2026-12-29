package pet.mallow;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.graphics.*;
import android.widget.RemoteViews;
import java.io.File;

public class Widget extends AppWidgetProvider {
    public void onUpdate(Context c, AppWidgetManager manager, int[] ids) {
        refresh(c);
    }
    static void refresh(Context c) {
        RemoteViews view = new RemoteViews(c.getPackageName(), R.layout.widget);
        int hour=java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY);
        int index=hour<6||hour>=20?0:hour<11?1:hour<17?2:3;
        Bitmap bitmap = BitmapFactory.decodeFile(new File(c.getFilesDir(),"scene"+index+".jpg").getPath());
        if (bitmap != null) view.setImageViewBitmap(R.id.scene, bitmap);
        view.setOnClickPendingIntent(R.id.scene, PendingIntent.getActivity(c,0,
            new Intent(c, Home.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_IMMUTABLE));
        AppWidgetManager.getInstance(c).updateAppWidget(new ComponentName(c,Widget.class),view);
    }
}
