import subprocess, shutil, pathlib, sys
SP=pathlib.Path(r'C:\Users\Kacper\AppData\Local\Temp\claude\s\976517000250\scratchpad')
CH=r'C:\Program Files\Google\Chrome\Application\chrome.exe'
# args: html_dir out_dir name:w:h ...
src=pathlib.Path(sys.argv[1]).resolve(); out=pathlib.Path(sys.argv[2]).resolve(); out.mkdir(exist_ok=True)
for spec in sys.argv[3:]:
    n,w,h=spec.split(':'); prof=SP/'prof2'; shutil.rmtree(prof,ignore_errors=True)
    subprocess.run([CH,'--headless=new','--disable-gpu','--hide-scrollbars',f'--user-data-dir={prof}',f'--window-size={w},{h}','--force-device-scale-factor=2','--virtual-time-budget=3000',f'--screenshot={out/(n+".png")}',(src/(n+'.html')).as_uri()],capture_output=True)
    print(n,(out/(n+'.png')).exists())
