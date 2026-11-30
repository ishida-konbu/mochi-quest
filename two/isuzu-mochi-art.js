export function paintIsuzuMochi(b,x,y,z,scale=1) {
  b.ball(x,y+.046*scale,z,.14*scale,.046*scale,.105*scale,'#f1e5cb');
  b.ball(x,y+.085*scale,z,.136*scale,.065*scale,.098*scale,'#713b3d');
  b.stroke([
    [x-.088*scale,y+.111*scale,z+.061*scale],
    [x-.021*scale,y+.134*scale,z+.028*scale],
    [x+.05*scale,y+.139*scale,z-.018*scale],
    [x+.091*scale,y+.113*scale,z-.053*scale],
  ],.006*scale,'#935052',10);
}
