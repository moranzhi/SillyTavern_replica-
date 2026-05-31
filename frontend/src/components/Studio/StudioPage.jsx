import React, { useEffect } from 'react';

import useAppLayoutStore from '../../Store/AppLayoutSlice';



/**

 * 兼容旧路由：studio → studio_edit

 */

function StudioPage() {

  const setActivePage = useAppLayoutStore((s) => s.setActivePage);



  useEffect(() => {

    setActivePage('studio_edit');

  }, [setActivePage]);



  return null;

}



export default StudioPage;

