import { tearShapes } from './tearGeometry';
test('both paper edges follow the sampled freehand cut',()=>{
 const cut=tearShapes([{x:5,y:0},{x:7,y:35},{x:4,y:70}],.8,6);
 expect(cut.paper).toContain('7% 35%');expect(cut.paper).toContain('4% 70%');
 expect(cut.strip).toContain('66.667% 70%');expect(cut.maxEdge).toBe(7);
});
test('a finished cut extends to the bottom and never paints the detached stub gap',()=>{
 const cut=tearShapes([{x:5,y:0},{x:7,y:80}],1,6);
 expect(cut.paper).toContain('7% 100%');
 expect(tearShapes([],0,6)).toBeNull();
});
