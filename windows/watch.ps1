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
 [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
 [DllImport("user32.dll")] public static extern IntPtr GetShellWindow();
 [DllImport("user32.dll")] public static extern IntPtr GetDesktopWindow();
 private static string Bounds(IntPtr h,int own){
    Rect r; uint pid;
    GetWindowThreadProcessId(h,out pid);
    if(h==IntPtr.Zero || h==GetShellWindow() || h==GetDesktopWindow() ||
       pid==own || !IsWindowVisible(h) || IsIconic(h) || !GetWindowRect(h,out r))
       return "0,0,0,0";
    return String.Join(",",r.left,r.top,r.right,r.bottom);
 }
 public static string Read(int own,long home){
    SetThreadDpiAwarenessContext(new IntPtr(-4));
    IntPtr h=GetForegroundWindow();
    int state;
    SHQueryUserNotificationState(out state);
    return state+","+Bounds(h,own)+","+h.ToInt64()+","+home+","+Bounds(new IntPtr(home),own);
 }
}
'@
$anchor = 0
while ($true) {
 try {
   [Console]::WriteLine([Scene]::Read([int]$args[0],$anchor))
   $reply = [Console]::ReadLine()
   if ($null -eq $reply) { break }
   $anchor = [long]$reply
 } catch { $anchor = 0 }
 Start-Sleep -Milliseconds 650
}
