package pet.mallow;
import java.util.*;

/** Position expressed as a fraction of free space, after reserving the sprite. */
final class Route {
    static final class Frame {
        final String sprite;
        final double x,y;
        Frame(String sprite,double x,double y){
            this.sprite=sprite; this.x=x; this.y=y;
        }
    }
    static final List<String> props=Arrays.asList("box","bag","bed","cushion","blanket","post","plant","platform","tunnel","shelf");
    static final String[] visitors={"butterfly","leaf","feather","yarn","bubble","mouse","ladybug","bird","cup","season","firefly"};
    final List<Frame> frames=new ArrayList<>();
    final boolean resting;
    final String item,visitor;
    final double baseX,baseY;
    final int width,height;
    static double bound(double x){return Math.max(0,Math.min(1,x));}

    Route(long slot,int hour,double start,double play,String action){
        this(slot,hour,start,play,action,320,410,100,"auto","","");
    }
    Route(long slot,int hour,double start,double play,String action,int w,int h,int size,String mode,String preferred,String nap){
        Random r=new Random(slot*21773L);
        boolean sleeping=action.equals("sleep") || ((hour<6||hour>=22)&&r.nextDouble()<.82);
        resting=sleeping || r.nextDouble()>.46+.38*play;
        width=(int)Math.min(Math.min(w,h*4./3),1.48*size);
        height=width*3/4;
        boolean large=!mode.equals("compact")&&Math.min(w,h)>=width*1.52&&
            (mode.equals("large")||w>=250&&h>=300);
        String chosen=props.contains(preferred)&&r.nextDouble()<.45?preferred:props.get(r.nextInt(props.size()));
        if(resting)chosen=Arrays.asList("bed","cushion","blanket").get(r.nextInt(3));
        item=large?chosen:"";
        visitor=!sleeping&&r.nextDouble()<(large?.62:.25)?visitors[(int)(Math.pow(r.nextDouble(),1.65)*visitors.length)]:"";
        double x=Math.max(.03,Math.min(.97,start));
        double end=x>.5?.04+.1*r.nextDouble():.86+.1*r.nextDouble();
        double y=.15+.72*r.nextDouble();
        baseX=resting?x:end;
        boolean elevated=item.equals("platform")||item.equals("shelf");
        baseY=elevated?.94:Math.min(.94,y+.14);
        double lift=item.equals("platform")?109:item.equals("shelf")?73:item.equals("bed")?14:
            item.equals("blanket")||item.equals("cushion")?18:0;
        double dest=bound(baseY-lift*width/170/Math.max(1,h-height));
        String dir=x>.5?"l":"r";
        if(resting){
            String sleep=Arrays.asList("side","back","curl").contains(nap)?nap:
                new String[]{"sleep","side","back","curl"}[r.nextInt(4)];
            for(int j=0;j<16;j++){
                String pose=sleeping?sleep+(j%2):j==4?"blink0":
                    j>=8&&j<=11?"groom"+(j-8):"sit"+(j%3);
                frames.add(new Frame(dir+"_"+pose,x,dest));
            }
            return;
        }
        if(item.equals("post")||item.equals("plant"))
            end=bound(end+(x>end?1:-1)*width*.2/Math.max(1,w-width));
        boolean fast=r.nextDouble()<.22;
        for(int leg=0;leg<2;leg++){
            String face=x<end?"r":"l";
            for(int j=0;j<24;j++){
                double u=j/23.;
                double v=u;
                if(elevated){
                    double climb=Math.max(.45,Math.abs(dest-y)/.78);
                    v=leg==0?Math.max(0,1-(1-u)/climb):Math.min(1,u/climb);
                }
                frames.add(new Frame(face+"_"+(fast?"run"+(j%6):"walk"+(j%8)),x+(end-x)*u,y+(dest-y)*v));
            }
            for(int j=0;j<16;j++){
                String pose=j<4?"sit0":j<12?"stretch"+(j/4%2):"blink0";
                if(leg==0)switch(item){
                    case "post": pose="scratch"+j%4;break;
                    case "box":case "bag":case "tunnel":pose=(j<7?"hide":"peek")+j%2;break;
                    case "blanket":case "bed":case "cushion":pose="knead"+j%4;break;
                    case "shelf":case "platform":case "plant":pose="watch"+j%3;break;
                    default:pose="groom"+j%4;
                }
                frames.add(new Frame(face+"_"+pose,end,dest));
            }
            double tmp=x;x=end;end=tmp;tmp=y;y=dest;dest=tmp;
        }
    }
}
