package pet.mallow;
import java.util.*;
import java.io.File;
import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;

public class RouteTest {
    public static void main(String[] args) throws Exception {
        Set<String> seen=new HashSet<>();
        for(int i=0;i<1000;i++){
            Route r=new Route(i,i%24,(i%11)/10.,.5,i%7==0?"sleep":"sit");
            if(i%7==0&&!r.resting)throw new AssertionError("sleep");
            Route.Frame last=r.frames.get(r.frames.size()-1);
            for(Route.Frame f:r.frames){
                if(f.x<0||f.x>1||f.y<0||f.y>1||Math.hypot(f.x-last.x,f.y-last.y)>.055)
                    throw new AssertionError("discontinuity");
                last=f;
                if(!seen.add(f.sprite))continue;
                for(int coat=0;coat<3;coat++){
                    BufferedImage im=ImageIO.read(new File("android/src/main/res/drawable-nodpi/cat"+coat+f.sprite+".png"));
                    int opaque=0,partial=0;
                    for(int y=0;y<im.getHeight();y++)for(int x=0;x<im.getWidth();x++){
                        int a=im.getRGB(x,y)>>>24;
                        if(a>0&&(x==0||y==0||x==im.getWidth()-1||y==im.getHeight()-1))
                            throw new AssertionError("clipped");
                        if(a==255)opaque++;
                        else if(a>0)partial++;
                    }
                    if(opaque<1000||partial<50)throw new AssertionError("alpha");
                }
            }
        }
        Set<String> furniture=new HashSet<>();
        for(int i=0;i<1000;i++){
            int w=145+i%600,h=145+(i*73)%640;
            for(String mode:new String[]{"compact","large","auto"}){
                Route route=new Route(i,12,.44,.65,"sit",w,h,55+i%91,mode,"","curl");
                if(route.width>w||route.height>h||mode.equals("compact")&&!route.item.isEmpty())
                    throw new AssertionError("resize");
                if(!route.item.isEmpty())furniture.add(route.item);
                for(Route.Frame f:route.frames)
                    if(f.x<0||f.x>1||f.y<0||f.y>1)throw new AssertionError("bounds");
            }
        }
        if(!furniture.containsAll(Route.props))throw new AssertionError("missing prop");
        System.out.println("3000 widget resizes and modes");
        System.out.println("1000 bounded routes, "+seen.size()*3+" transparent sprite variants");
    }
}
