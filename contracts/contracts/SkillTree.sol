// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title SkillTree — On-chain skill badges and endorsements
contract SkillTree {
    struct Skill {
        string name;
        string category;
        string proof; // URL or description
        uint256 addedAt;
        address[] endorsers;
        mapping(address => bool) endorsed;
    }

    mapping(address => Skill[]) private skills;
    mapping(address => bool) public hasProfile;
    address[] public members;
    uint256 public totalSkills;

    event SkillAdded(address indexed person, uint256 index, string name);
    event SkillEndorsed(address indexed person, uint256 index, address endorser);

    function addSkill(string calldata name, string calldata category, string calldata proof) external {
        require(bytes(name).length > 0, "No name");
        if (!hasProfile[msg.sender]) {
            members.push(msg.sender);
            hasProfile[msg.sender] = true;
        }
        uint256 idx = skills[msg.sender].length;
        skills[msg.sender].push();
        Skill storage s = skills[msg.sender][idx];
        s.name = name;
        s.category = category;
        s.proof = proof;
        s.addedAt = block.timestamp;
        totalSkills++;
        emit SkillAdded(msg.sender, idx, name);
    }

    function endorse(address person, uint256 skillIndex) external {
        require(person != msg.sender, "Cannot self-endorse");
        Skill storage s = skills[person][skillIndex];
        require(!s.endorsed[msg.sender], "Already endorsed");
        s.endorsed[msg.sender] = true;
        s.endorsers.push(msg.sender);
        emit SkillEndorsed(person, skillIndex, msg.sender);
    }

    function getSkillCount(address person) external view returns (uint256) {
        return skills[person].length;
    }

    function getSkill(address person, uint256 index) external view returns (
        string memory name, string memory category, string memory proof,
        uint256 addedAt, uint256 endorsementCount, bool iEndorsed
    ) {
        Skill storage s = skills[person][index];
        return (s.name, s.category, s.proof, s.addedAt, s.endorsers.length, s.endorsed[msg.sender]);
    }

    function getSkillNames(address person) external view returns (
        string[] memory names, string[] memory categories, uint256[] memory endorsements, uint256[] memory timestamps
    ) {
        uint256 len = skills[person].length;
        names = new string[](len);
        categories = new string[](len);
        endorsements = new uint256[](len);
        timestamps = new uint256[](len);
        for (uint256 i = 0; i < len; i++) {
            names[i] = skills[person][i].name;
            categories[i] = skills[person][i].category;
            endorsements[i] = skills[person][i].endorsers.length;
            timestamps[i] = skills[person][i].addedAt;
        }
    }

    function getRecentMembers(uint256 count) external view returns (address[] memory) {
        uint256 len = members.length;
        uint256 n = count > len ? len : count;
        address[] memory result = new address[](n);
        for (uint256 i = 0; i < n; i++) result[i] = members[len - 1 - i];
        return result;
    }
}
