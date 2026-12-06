import { useEffect, useState } from 'react';
import { loadCityOutline } from './cityOutlineStore';
import { graduationCover } from './graduationPhotoAssets';

export default function useGraduationReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let mounted = true;
    let minimumTimer, maximumTimer;
    const minimum = new Promise(resolve => { minimumTimer = setTimeout(resolve, 2500); });
    const maximum = new Promise(resolve => { maximumTimer = setTimeout(resolve, 3000); });
    const portrait = new Image();
    portrait.src = '/photos/graduation/graduation-usf-sign.jpg';
    const flag = new Image();
    flag.sizes = graduationCover.sizes;
    flag.srcset = graduationCover.srcSet;
    flag.src = graduationCover.src;
    const assets = Promise.allSettled([
      document.fonts?.ready,
      portrait.decode?.(),
      flag.decode?.(),
      loadCityOutline({id:4174757,name:'Tampa',latitude:27.9506,longitude:-82.4572}),
    ]);
    // Show the invitation after 2.5 seconds, allowing up to 3 seconds for assets.
    Promise.all([minimum, Promise.race([assets, maximum])]).then(() => {
      if (mounted) setReady(true);
    });
    return () => { mounted = false; clearTimeout(minimumTimer); clearTimeout(maximumTimer); };
  }, []);
  return ready;
}
