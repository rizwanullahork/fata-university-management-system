<?php
session_start();
require "php/config.php";
require_once "php/functions.php";
$user = new login_registration_class();
$admin_id = $_SESSION['admin_id'];
$admin_name = $_SESSION['admin_name'];
if (isset($_REQUEST['id'])) {
	$st_id = $_REQUEST['id'];
} else {
	header('Location: admin.php');
	exit();
}

if (!$user->get_admin_session()) {
	header('Location: index.php');
	exit();
}
?>
<?php
$pageTitle = "Student Details";
include "php/headertop_admin.php";
?>
<div class="profile">
	<p style="font-size:18px;text-align:center;background:#1abc9c;color:#fff;padding:10px;margin:0"><?php $user->getusername($st_id); ?> <i class="fa fa-check-circle" aria-hidden="true"></i></p>
	<table class="tab_one">
		<?php
		$getuser = $user->getuserbyid($st_id);
		while ($row = $getuser->fetch_assoc()) {
		?>
			<tr>
				<td></td>
				<?php if (empty($row['img'])) { ?>
					<td><img src="img/default.png" style="height:180px; width:180px; border:1px #1ABC9C solid;border-radius:90px" alt="" /></td>
				<?php } else { ?>
					<td><img src="img/student/<?php echo $row['img']; ?>" style="margin-left:-15%;height:180px; width:180px; border:1px #1ABC9C solid;border-radius:90px" alt="" /></td>
				<?php } ?>
			</tr>
			<tr>
				<td style="text-align: center;width: 50%;"><b>Student ID:</b> </td>
				<td style="text-align: center"><?php echo $row['st_id']; ?></td>
			</tr>
			<tr>
				<td style="text-align: center"><b>Name:</b> </td>
				<td style="text-align: center"><?php echo $row['name']; ?></td>
			</tr>
			<tr>
				<td style="text-align: center"><b>E-mail:</b> </td>
				<td style="text-align: center"><?php echo $row['email']; ?></td>
			</tr>
			<tr>
				<td style="text-align: center"><b>Birthday:</b> </td>
				<td style="text-align: center"><?php echo $row['bday']; ?></td>
			</tr>
			<tr>
				<td style="text-align: center"><b>Program:</b> </td>
				<td style="text-align: center"><?php echo $row['program']; ?></td>
			</tr>
			<tr>
				<td style="text-align: center"><b>Contact:</b> </td>
				<td style="text-align: center"><?php echo $row['contact']; ?></td>
			</tr>
			<tr>
				<td style="text-align: center"><b>Gender:</b> </td>
				<td style="text-align: center"><?php echo $row['gender']; ?></td>
			</tr>
			<tr>
				<td style="text-align: center"><b>Address:</b> </td>
				<td style="text-align: center"><?php echo $row['address']; ?></td>
			</tr>
			<tr>
				<td style="text-align: center"><b>Update Profile:</b> </td>
				<td style="text-align: center"><a href="admin_single_student_update.php?id=<?php echo $row['st_id']; ?>"><button class="editbtn">Edit Profile</button></a></td>
			</tr>
		<?php  } ?>
	</table>
	<div class="back fix">
		<p style="text-align:center"><a href="admin_all_student.php"><button class="editbtn">Back to student list</button></a></p>
	</div>

</div>

<?php include "php/footerbottom.php"; ?>