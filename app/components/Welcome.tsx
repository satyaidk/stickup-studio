import { ArrowDownRight, ArrowRight, FolderOpen, Grid2X2, History, ImagePlus, Shapes } from 'lucide-react';
import { useEditor } from '../editor';
import Flower from '../Flower';

export function Welcome() {
  const {browse,drafts,library,libraryError,switchSheet,open}=useEditor();
  return <div className="empty welcome">
    <div className="welcome-art" aria-hidden="true">
      <div className="welcome-paper">
        <span className="paper-corner corner-top-left"/>
        <span className="paper-corner corner-top-right"/>
        <span className="paper-corner corner-bottom-left"/>
        <span className="paper-corner corner-bottom-right"/>
        <div className="welcome-illustration"><Flower/></div>
      </div>
    </div>
    <div className="welcome-content">
      <h1>Make a sticker</h1>
      <p>Turn your artwork into an individual sticker or a print-ready sheet.</p>
      <button className="primary welcome-upload" onClick={browse}>
        <ImagePlus/>Upload image <ArrowRight className="welcome-arrow" aria-hidden="true"/>
      </button>
      <small className="welcome-file-note">PNG, JPG or WebP · Up to 10 MB</small>
      <div className="welcome-options">
        <button onClick={()=>open('New design')}><Shapes/>Create with text and shapes<ArrowDownRight aria-hidden="true"/></button>
        <button onClick={switchSheet}><Grid2X2/>Start with an A4 sheet<ArrowDownRight aria-hidden="true"/></button>
        <button onClick={library}><FolderOpen/>Open a saved project<ArrowDownRight aria-hidden="true"/></button>
      </div>
      {!!drafts.length && <button className="resume-draft" onClick={library}>
        <History/>Review {drafts.length} recovery {drafts.length===1?'draft':'drafts'}
      </button>}
      {libraryError && <button className="link" onClick={library}>Retry checking local drafts</button>}
    </div>
  </div>;
}
