package pet.mallow;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/** Coordinates are fractions of the space left after reserving the sprite. */
final class Route {
    static final class Frame {
        final String sprite;
        final double x,y;
        Frame(String sprite,double x,double y){
            this.sprite=sprite; this.x=x; this.y=y;
        }
    }
    final List<Frame> frames=new ArrayList<>();
    final boolean resting;
    Route(long slot,int hour,double start,double play,String action){
        Random r=new Random(slot*21773L);
        boolean sleeping=action.equals("sleep") ||
            ((hour<6||hour>=22)&&r.nextDouble()<.82);
        resting=sleeping || r.nextDouble()>.48+.35*play;
        double x=Math.max(.04,Math.min(.96,start));
        double y=.08+.84*r.nextDouble();
        String dir=x>.5?"l":"r";
        if(resting){
            for(int j=0;j<14;j++){
                String pose=sleeping?"sleep"+(j%3):j==4?"blink0":
                    j>=8&&j<=11?"groom"+(j-8):"sit"+(j%3);
                frames.add(new Frame(dir+"_"+pose,x,y));
            }
            return;
        }
        double end=x>.5?.02+.16*r.nextDouble():.82+.16*r.nextDouble();
        double other=Math.max(.03,Math.min(.97,y+.35*r.nextDouble()-.175));
        for(int leg=0;leg<2;leg++){
            String face=x<end?"r":"l";
            for(int j=0;j<24;j++){
                double u=j/23.0;
                frames.add(new Frame(face+"_walk"+(j%8),x+(end-x)*u,y+(other-y)*u));
            }
            for(int j=0;j<16;j++){
                String pose=j<4?"sit0":leg==0?"groom"+(j%4):
                    j<12?"stretch"+(j/4%2):"blink0";
                frames.add(new Frame(face+"_"+pose,end,other));
            }
            double tmp=x;x=end;end=tmp;tmp=y;y=other;other=tmp;
        }
    }
}
