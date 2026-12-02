"""Physical four-Panda pot loading program.

The caller supplies the shared ``Workcell``.  This module only commands robot
actuators; free-object state remains entirely under MuJoCo dynamics.
"""
import numpy as np
from stockpot_bench import HOB_XY,PLATE_TOP


HOME = np.array([1.570796, -.785398, 0., -2.356194, 0., 1.570796, .785398])
POT_ROTATIONS = {
    0: np.diag([-1., 1., -1.]),
    2: np.diag([1., -1., -1.]),
}


def top_rotation(yaw=0.):
    c, s = np.cos(yaw), np.sin(yaw)
    return np.array([[c, s, 0.], [s, -c, 0.], [0., 0., -1.]])


def _inside_gate(food):
    return {
        'type': 'inside', 'object': food, 'container': 'cooking_pot',
        'radius': .075, 'minZ': .01, 'maxZ': .1,
    }


def _drop_in_pot(w, arm, food, local_release):
    food_position, food_rotation = w.pose(food)
    w.move_object(
        f'Arm {arm + 1} raise {food} to transfer clearance', arm, food,
        food_position + [0., 0., .12], food_rotation, duration=2.,
    )
    pot_position, pot_rotation = w.pose('cooking_pot')
    high_position = pot_position + pot_rotation @ np.asarray(local_release)
    w.move_object(
        f'Arm {arm + 1} transport {food} to high pot edge', arm, food,
        high_position, food_rotation, duration=5.,
    )
    # Cross the rim high, then bring the ingredient closer before opening.
    w.move_object(f'Arm {arm+1} lower {food} over the opening',arm,food,
                  high_position-[0,0,.063],food_rotation,duration=2.)
    carried_pot = {a: o for a, o in w.holds.items() if a != arm}
    w.phase(
        f'Arm {arm + 1} drop {food} into pot', 4.,
        grippers={arm: 255}, carry=carried_pot,
    )
    w.phase(
        f'Settle {food} inside pot', .8,
        carry=carried_pot, gates=[_inside_gate(food)], settle_timeout=1.,
    )
    del w.holds[arm]
    w.phase(f'Arm {arm+1} clear the pot rim',1.5,
            targets={arm:(w.tcp(arm)+[0.,0.,.085],w.rot(arm))})
    w.phase(
        f'Arm {arm + 1} clear after dropping {food}', 2.5,
        joint_targets={arm: HOME}, touch={arm: food},
    )


def _lower_loaded_pot(w):
    position, rotation = w.pose('cooking_pot')
    target_position = np.array([*HOB_XY, PLATE_TOP+.002])
    targets = {}
    for arm in (0, 2):
        local_point = rotation.T @ (w.tcp(arm) - position)
        local_rotation = rotation.T @ w.rot(arm)
        targets[arm] = (
            target_position + rotation @ local_point,
            rotation @ local_rotation,
        )
    inside = [_inside_gate('carrot'), _inside_gate('tomato')]
    support = {'type': 'support', 'object': 'cooking_pot', 'body': 'cold_hob'}
    w.phase('Carry loaded pot from trivet to hob',5.,targets={a:(xyz+[0,0,.042],rot) for a,(xyz,rot) in targets.items()},
            gates=inside+[{'type':'grasp','object':'cooking_pot','arm':a} for a in (0,2)])
    w.phase('Lower loaded pot onto burner', 3., targets=targets, gates=inside, settle_timeout=1.)
    # The closed fingers guide the final sub-mm load transfer, while pad
    # support—not bilateral handle contact—becomes the required constraint.
    for attempt in range(4):
        if w.gate(support)[0]:
            break
        targets = {
            arm: (np.asarray(pose[0]) - [0., 0., .0005], pose[1])
            for arm, pose in targets.items()
        }
        w.phase(
            f'Transfer weight to burner {attempt + 1}', .6,
            targets=targets, carry={}, gates=inside, settle_timeout=1.,
        )
    gates = inside + [support,_on_burner()]
    w.phase('Confirm loaded pot support', .3, carry={}, gates=gates, settle_timeout=1.)

    w.phase(
        'Loosen both pot handles', 1.5,
        grippers={0: 130, 2: 130}, carry={}, gates=gates, settle_timeout=1.,
    )
    outside = {
        a:(np.array([-.0035,sign*.1280,.2155])+[*HOB_XY,PLATE_TOP-.116],POT_ROTATIONS[a])
        for a,sign in [(0,-1),(2,1)]
    }
    w.phase(
        'Withdraw fingers radially from handles', 1.5, targets=outside,
        touch={0: 'cooking_pot', 2: 'cooking_pot'}, carry={}, gates=gates, settle_timeout=1.,
    )
    retreat = {
        arm: (np.asarray(pose[0]) + [0., 0., .12], pose[1])
        for arm, pose in outside.items()
    }
    released = gates + [{'type': 'released', 'object': 'cooking_pot'}]
    w.phase(
        'Lift fingers clear of handle loops', 2.5, targets=retreat,
        touch={0: 'cooking_pot', 2: 'cooking_pot'}, carry={}, gates=released, settle_timeout=1.,
    )
    w.phase(
        'Open clear grippers fully', 1.,
        grippers={0: 255, 2: 255}, carry={}, gates=released, settle_timeout=1.,
    )
    del w.holds[0]
    del w.holds[2]


def _on_burner():
    return {'type':'inside','object':'cooking_pot','container':'cold_hob','radius':.009,'minZ':.05,'maxZ':.08}

def run_pot(w):
    """Load two ingredients on a trivet, then lift and dock the pot together."""
    # Load a supported pot, then carry it. Keeping both handle grippers out
    # of the opening lets the loaders release closer to the rim.
    carrot_position, carrot_rotation = w.pose('carrot')
    carrot_grasp = carrot_position + carrot_rotation @ np.array([0., 0., .0185])
    carrot_grasp[2] = .140
    w.pick(1, 'carrot', carrot_grasp, top_rotation(np.pi / 2))
    _drop_in_pot(w, 1, 'carrot', [0., -.038, .200])

    tomato_position, tomato_rotation = w.pose('tomato')
    tomato_grasp = tomato_position + tomato_rotation @ np.array([0., 0., .03])
    w.pick(3, 'tomato', tomato_grasp, top_rotation(np.pi / 2))
    _drop_in_pot(w, 3, 'tomato', [0., .036, .200])
    insert = {
        0: ([-.0035, -.1280, .2155], POT_ROTATIONS[0]),
        2: ([-.0035, .1280, .2155], POT_ROTATIONS[2]),
    }
    above = {
        arm: (np.asarray(pose[0]) + [0., 0., .13], pose[1])
        for arm, pose in insert.items()
    }
    touch_pot = {0: 'cooking_pot', 2: 'cooking_pot'}
    w.phase('Approach pot handles from above', 3., above,
            grippers={0: 130, 2: 130}, touch=touch_pot)
    w.phase('Insert fingers around pot handles', 2.5, insert,
            touch=touch_pot)

    grasp = {
        0: ([-.0035, -.1199, .2155], POT_ROTATIONS[0]),
        2: ([-.0035, .1199, .2155], POT_ROTATIONS[2]),
    }
    w.phase('Recenter fingers around handle bars', 1.5, grasp,
            touch=touch_pot)
    w.phase(
        'Close both pot handles', 2., grippers={0: 0, 2: 0},
        touch=touch_pot,
        gates=[
            {'type': 'grasp', 'object': 'cooking_pot', 'arm': 0},
            {'type': 'grasp', 'object': 'cooking_pot', 'arm': 2},
        ],
    )
    w.holds[0] = 'cooking_pot'
    w.holds[2] = 'cooking_pot'
    lifted = {
        arm: (np.asarray(pose[0]) + [0., 0., .035], pose[1])
        for arm, pose in grasp.items()
    }
    w.phase(
        'Lift the loaded stockpot', 3., lifted,
        gates=[
            {'type': 'grasp', 'object': 'cooking_pot', 'arm': 0},
            {'type': 'grasp', 'object': 'cooking_pot', 'arm': 2},
            {'type': 'height', 'object': 'cooking_pot', 'minZ': .145},
        ],
    )

    _lower_loaded_pot(w)
    final_gates = [
        _inside_gate('carrot'), _inside_gate('tomato'),
        {'type': 'support', 'object': 'cooking_pot', 'body': 'cold_hob'}, _on_burner(),
        {'type': 'released', 'object': 'cooking_pot'},
        {'type': 'home'},
    ]
    w.phase(
        'Pot task complete - all arms home', 3.,
        joint_targets={arm: HOME for arm in range(4)},
        gates=final_gates, settle_timeout=1.,
    )
