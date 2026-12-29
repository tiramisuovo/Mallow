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
        this(slot,hour,start,play,action,w,h,size,mode,preferred,nap,"",.5);
    }
    Route(long slot,int hour,double start,double play,String action,int w,int h,int size,String mode,String preferred,String nap,String pinned,double position){
        this(slot,hour,start,play,action,w,h,size,mode,preferred,nap,pinned,position,1,0);
    }
    Route(long slot,int hour,double start,double play,String action,int w,int h,int size,String mode,String preferred,String nap,String pinned,double position,double activity,double shelfLevel){
        Random r=new Random(slot*21773L);
        boolean sleeping=action.equals("sleep") || ((hour<6||hour>=22)&&r.nextDouble()<.82);
        resting=sleeping || r.nextDouble()>(.24+.28*play)*activity;
        boolean room=!mode.equals("compact")&&(mode.equals("large")||w>=250&&h>=300);
        width=(int)Math.min(Math.min(room?w*.41:w,room?h*.6:h*4./3),1.48*size);
        height=width*3/4;
        boolean large=!mode.equals("compact")&&Math.min(w,h)>=width*1.52&&
            (mode.equals("large")||w>=250&&h>=300);
        String chosen=props.contains(preferred)&&r.nextDouble()<.45?preferred:props.get(r.nextInt(props.size()));
        if(resting)chosen=Arrays.asList("bed","cushion","blanket").get(r.nextInt(3));
        boolean fixed=large&&(props.contains(pinned)||pinned.equals("window"));
        item=large?(fixed?pinned:chosen):"";
        String event=!sleeping&&r.nextDouble()<(large?.38:.16)*activity?visitors[(int)(Math.pow(r.nextDouble(),1.65)*visitors.length)]:"";
        visitor=resting&&event.equals("mouse")?"":event;
        double x=Math.max(.03,Math.min(.97,start));
        double end=x>.5?.04+.1*r.nextDouble():.86+.1*r.nextDouble();

        baseX=fixed?bound(position):resting?x:end;

        boolean wall=item.equals("post")||item.equals("plant");
        if(!item.isEmpty()){
            end=baseX;
            x=baseX>.5?.01:.99;
        }
        double sx=width/170./Math.max(1,w-width),sy=width/170./Math.max(1,h-height);
        double extra=fixed&&item.equals("shelf")?bound(shelfLevel)*Math.max(0,.92/sy-73):0;
        baseY=bound(1-extra*sy);
        if(wall)end=bound(baseX+Math.signum(x-baseX)*sx*(item.equals("post")?59:80));
        double lift=item.equals("window")?13:item.equals("platform")?111:item.equals("shelf")?73+extra:item.equals("bed")?15:
            item.equals("blanket")||item.equals("cushion")?19:0;
        double rim=item.equals("box")||item.equals("bag")||item.equals("tunnel")?65:Math.max(36,lift);
        double dest=bound(1-lift*sy);
        if(resting&&!item.isEmpty())x=end;
        String dir=x>.5?"l":"r";
        if(resting){
            String sleep=Arrays.asList("side","loaf","curl").contains(nap)?nap:
                new String[]{"sleep","side","loaf","curl"}[r.nextInt(4)];
            for(int j=0;j<16;j++){
                String pose=sleeping?sleep+(j%2):j==4?"blink0":
                    j>=8&&j<=11?"groom"+(j-8):"sit"+(j%3);
                frames.add(new Frame(dir+"_"+pose,x,dest));
            }
            return;
        }
        boolean fast=visitor.equals("mouse")||r.nextDouble()<.12;
        double startX=x;
        boolean jump=!wall&&!item.isEmpty();
        double approach=jump?bound(end+Math.signum(x-end)*Math.min(Math.abs(x-end),124*sx)):end;
        // Traverse the footprint only while the paws are above the rim.
        double clear=bound(1-(rim+6)*sy);
        int rise=jump?(int)Math.ceil((1-clear)*38):0;
        int cross=jump?(int)Math.ceil(Math.abs(end-approach)*23):0;
        int land=jump?(int)Math.ceil((dest-clear)*38):0;
        int walk=Math.max(6,(int)Math.ceil(Math.abs(x-approach)*22));
        int framesPerLeg=walk+rise+cross+land;
        for(int leg=0;leg<2;leg++){
            String face=x<end?"r":"l";
            for(int j=0;j<=framesPerLeg;j++){
                int tick=leg==0?j:framesPerLeg-j;
                double fx,fy;
                if(tick<=walk){fx=startX+(approach-startX)*tick/walk;fy=1;}
                else if(tick<=walk+rise){
                    double u=1-(tick-walk)/(double)rise;
                    fx=approach;fy=clear+(1-clear)*u*u;
                }else if(tick<=walk+rise+cross){
                    double u=(tick-walk-rise)/(double)cross;
                    fx=approach+((leg==0?end:x)-approach)*u;
                    fy=clear-.04*4*u*(1-u);
                }else{
                    double u=(tick-walk-rise-cross)/(double)land;
                    fx=leg==0?end:x;
                    fy=clear+(dest-clear)*u*u;
                }
                if(item.isEmpty()&&visitor.equals("butterfly")){
                    double u=tick/(double)walk;
                    fy=1-.22*Math.max(0,Math.sin(Math.PI*(u-.3)/.65));
                }
                frames.add(new Frame(face+"_"+(fast?"run"+(j%6):"walk"+(j%8)),bound(fx),bound(fy)));
            }
            for(int j=0;j<16;j++){
                String pose=j<4?"sit0":j<12?"stretch"+(j/4%2):"blink0";
                if(leg==0)switch(item){
                    case "post": pose="scratch"+j%4;break;
                    case "box":case "bag":case "tunnel":pose=(j<7?"hide":"peek")+j%2;break;
                    case "blanket":case "bed":case "cushion":pose="knead"+j%4;break;
                    case "window":case "shelf":case "platform":case "plant":pose="watch"+j%3;break;
                    default:pose="groom"+j%4;
                }
                frames.add(new Frame(face+"_"+pose,end,leg==0?dest:1));
            }
            double tmp=x;x=end;end=tmp;
        }
    }
}
