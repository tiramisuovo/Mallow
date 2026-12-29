$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class Scene {
 [StructLayout(LayoutKind.Sequential)] public struct Rect { public int left,top,right,bottom; }
 [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out Rect r);
 [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
 [DllImport("shell32.dll")] public static extern int SHQueryUserNotificationState(out int state);
 [DllImport("user32.dll")] public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
 public static string Read(int own){
    SetThreadDpiAwarenessContext(new IntPtr(-4));
    IntPtr h=GetForegroundWindow();
    Rect r; int state; uint pid;
    SHQueryUserNotificationState(out state);
    GetWindowThreadProcessId(h,out pid);
    if(pid==own || !GetWindowRect(h,out r))return state+",0,0,0,0";
    var name=System.Diagnostics.Process.GetProcessById((int)pid).ProcessName;
    if(name=="explorer" && r.top==0 && r.left==0)return state+",0,0,0,0";
    return String.Join(",", state,r.left,r.top,r.right,r.bottom);
 }
}
'@
while ($true) {
 try { [Console]::WriteLine([Scene]::Read([int]$args[0])) } catch { }
 Start-Sleep -Milliseconds 650
}
