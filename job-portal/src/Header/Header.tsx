import { IconBriefcase2 } from "@tabler/icons-react";
import { IconBellRinging2Filled } from "@tabler/icons-react";
import { IconSettingsFilled } from "@tabler/icons-react";
import { Avatar } from "@mantine/core";

const Header = () => {
  return (
    <div className="w-full bg-black px-6 text-white h-28 flex justify-between items-center ">
      <div className="flex items-center gap-2">
        <IconBriefcase2 size={32} />
        <div className="text-3xl font-semibold">Job Portal</div>
      </div>
      <div className="flex gap-4 items-center">
        <a href="">Find Jobs</a>
        <a href="">Find Talent</a>
        <a href="">Upload Jobs</a>
        <a href="">About Us</a>
      </div>
      <div className="flex gap-4 items-center">
        <IconBellRinging2Filled />
        <div className="flex gap-2 items-center">
          <div>Rohit Kumar</div>
          <Avatar src="avatar.png" alt="it's me" />
        </div>
        <IconSettingsFilled />
      </div>
    </div>
  );
};
export default Header;
