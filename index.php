<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>OpenShift workshop</title>
<h1>Workshop supply list</h1>
<ul>
<?php foreach (['Laptop', 'Notebook', 'Charger'] as $item): ?>
  <li><?= htmlspecialchars($item, ENT_QUOTES, 'UTF-8') ?></li>
<?php endforeach; ?>
</ul>
</html>
