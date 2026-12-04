<?php
// Redirect root "/" to the public landing page so all relative frontend/backend paths stay intact
header('Location: frontend/index.html');
exit;
