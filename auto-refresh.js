/* Rafraîchissement automatique : contourne le cache de GitHub Pages.
   Compare version.json (jamais mis en cache) à la dernière version vue ;
   si elle a changé, recharge la page une seule fois, sans interrompre une saisie. */
(function(){
  var K='bf-version';
  function check(){
    fetch('version.json?t='+Date.now(),{cache:'no-store'})
      .then(function(r){return r.ok?r.json():null})
      .then(function(j){
        if(!j||!j.version)return;
        var seen=localStorage.getItem(K);
        if(seen&&seen!==j.version){
          var a=document.activeElement;
          if(document.getElementById('scan')||document.getElementById('s_c'))return;
          if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;
          localStorage.setItem(K,j.version);location.reload();return;
        }
        localStorage.setItem(K,j.version);
      }).catch(function(){});
  }
  check();
  document.addEventListener('visibilitychange',function(){if(!document.hidden)check()});
  setInterval(check,5*60*1000);
})();
